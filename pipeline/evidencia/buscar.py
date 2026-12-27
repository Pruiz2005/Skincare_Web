"""Comando `buscar`: ejecuta las búsquedas y añade los candidatos nuevos."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field, replace

from evidencia.almacen import Entrada, actualizar, entrada_desde_articulo
from evidencia.articulo import leer_articulos
from evidencia.clasificar import TipoEstudio, clasificar
from evidencia.consultas import Consulta
from evidencia.europepmc import ClienteEuropePMC
from evidencia.pubmed import ClientePubMed


@dataclass
class Informe:
    encontrados: dict[str, int] = field(default_factory=dict)
    """Resultados totales de cada búsqueda en su fuente."""
    nuevos: dict[str, list[str]] = field(default_factory=lambda: defaultdict(list))
    """PMIDs añadidos por cada búsqueda."""
    actualizados: int = 0
    no_propuestos: dict[str, str] = field(default_factory=dict)
    """PMID → motivo (retractado, carta, tipo no incluido…)."""
    retractados_ya_revisados: list[str] = field(default_factory=list)
    """Artículos que estaban en la base y ahora constan como retractados."""


def buscar(
    cliente: ClientePubMed,
    consultas: Sequence[Consulta],
    entradas: dict[str, Entrada],
    hoy: str,
    europepmc: ClienteEuropePMC | None = None,
) -> Informe:
    """Modifica `entradas`: añade candidatos nuevos y refresca los que ya estaban.

    Nunca borra una entrada ni toca su revisión.
    """
    informe = Informe()
    consultas_por_pmid: dict[str, list[str]] = defaultdict(list)
    for consulta in consultas:
        if consulta.fuente == "europepmc":
            if europepmc is None:
                raise ValueError(f"{consulta.id}: falta el cliente de Europe PMC")
            resultado = europepmc.buscar(consulta.termino_completo, maximo=consulta.maximo)
        else:
            resultado = cliente.buscar(consulta.termino_completo, maximo=consulta.maximo)
        informe.encontrados[consulta.id] = resultado.total
        for pmid in resultado.pmids:
            consultas_por_pmid[pmid].append(consulta.id)

    pmids = sorted(consultas_por_pmid, key=int)
    for xml in cliente.descargar(pmids):
        for articulo in leer_articulos(xml):
            ids = tuple(consultas_por_pmid.get(articulo.pmid, []))
            anterior = entradas.get(articulo.pmid)
            if anterior is not None:
                entradas[articulo.pmid] = actualizar(anterior, articulo, ids, hoy)
                informe.actualizados += 1
                if articulo.retractado and not anterior.retractado:
                    informe.retractados_ya_revisados.append(articulo.pmid)
                continue
            clasificacion = clasificar(articulo)
            if not clasificacion.se_propone:
                informe.no_propuestos[articulo.pmid] = clasificacion.motivo
                continue
            entradas[articulo.pmid] = entrada_desde_articulo(articulo, ids, hoy)
            for id_ in ids:
                informe.nuevos[id_].append(articulo.pmid)
    return informe


def anadir(
    cliente: ClientePubMed,
    pmids: Sequence[str],
    consultas: Sequence[str],
    entradas: dict[str, Entrada],
    hoy: str,
    tipo_manual: TipoEstudio | None = None,
) -> dict[str, str]:
    """Añade artículos concretos por PMID (p. ej. referencias que las búsquedas no encuentran).

    Quedan pendientes de revisión. Devuelve PMID → resultado.
    """
    resultado: dict[str, str] = {}
    leidos = {a.pmid: a for xml in cliente.descargar(list(pmids)) for a in leer_articulos(xml)}
    for pmid in pmids:
        articulo = leidos.get(pmid)
        if articulo is None:
            resultado[pmid] = "no existe en PubMed"
            continue
        anterior = entradas.get(pmid)
        if anterior is not None:
            if tipo_manual is not None:
                anterior = replace(anterior, tipo_manual=tipo_manual)
            entradas[pmid] = actualizar(anterior, articulo, tuple(consultas), hoy)
            resultado[pmid] = "ya estaba: búsquedas y datos actualizados"
            continue
        entrada = entrada_desde_articulo(articulo, tuple(consultas), hoy, tipo_manual)
        if entrada.nivel is None:
            motivo = clasificar(articulo).motivo
            resultado[pmid] = f"no añadido: {motivo}. Si es un error de PubMed, indica el tipo con --tipo"
            continue
        entradas[pmid] = entrada
        resultado[pmid] = "añadido, pendiente de revisión"
    return resultado


@dataclass
class Comprobacion:
    comprobados: int = 0
    retractados: list[str] = field(default_factory=list)
    """Aceptados que ahora constan como retractados."""
    desaparecidos: list[str] = field(default_factory=list)
    """Aceptados que PubMed ya no devuelve (muy raro: PMID borrado o fusionado)."""


def comprobar(cliente: ClientePubMed, entradas: dict[str, Entrada], hoy: str) -> Comprobacion:
    """Vuelve a leer de PubMed, sin caché, los estudios aceptados y actualiza sus datos."""
    aceptados = sorted((p for p, e in entradas.items() if e.revision.estado == "aceptado"), key=int)
    informe = Comprobacion()
    leidos = {a.pmid: a for xml in cliente.descargar(aceptados, caducidad=0) for a in leer_articulos(xml)}
    for pmid in aceptados:
        articulo = leidos.get(pmid)
        if articulo is None:
            informe.desaparecidos.append(pmid)
            continue
        entradas[pmid] = actualizar(entradas[pmid], articulo, (), hoy)
        informe.comprobados += 1
        if articulo.retractado:
            informe.retractados.append(pmid)
    return informe
