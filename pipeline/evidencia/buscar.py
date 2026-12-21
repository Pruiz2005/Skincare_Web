"""Comando `buscar`: ejecuta las búsquedas y añade los candidatos nuevos."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field

from evidencia.almacen import Entrada, actualizar, entrada_desde_articulo
from evidencia.articulo import leer_articulos
from evidencia.clasificar import clasificar
from evidencia.consultas import Consulta
from evidencia.pubmed import ClientePubMed


@dataclass
class Informe:
    encontrados: dict[str, int] = field(default_factory=dict)
    """Resultados totales en PubMed de cada búsqueda."""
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
) -> Informe:
    """Modifica `entradas`: añade candidatos nuevos y refresca los que ya estaban.

    Nunca borra una entrada ni toca su revisión.
    """
    informe = Informe()
    consultas_por_pmid: dict[str, list[str]] = defaultdict(list)
    for consulta in consultas:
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
