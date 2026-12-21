"""Comando `revisar`: revisión humana de los candidatos, uno a uno, en la terminal."""

from __future__ import annotations

import textwrap
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass, replace
from typing import get_args

from evidencia.almacen import Entrada, Estado, Revision
from evidencia.clasificar import NOMBRE_TIPO, TipoEstudio
from evidencia.consultas import Consulta

ORDEN_TIPOS: tuple[TipoEstudio, ...] = get_args(TipoEstudio)  # de más fuerte a más débil
ANCHO = 88

AYUDA = "[a] aceptar  [d] descartar  [l] luego  [n] nota  [s] saltar  [q] salir"
DECISIONES: dict[str, Estado] = {"a": "aceptado", "d": "descartado", "l": "aplazado"}


@dataclass(frozen=True)
class Filtro:
    estados: frozenset[Estado] = frozenset({"pendiente"})
    consulta: str | None = None
    regla: str | None = None
    solo_alta: bool = False


def cola(entradas: Iterable[Entrada], consultas: Sequence[Consulta], filtro: Filtro) -> list[Entrada]:
    """Entradas a revisar: del tipo de estudio más fuerte al más débil y, dentro, de la más reciente."""
    reglas_por_consulta = {c.id: set(c.reglas) for c in consultas}

    def pasa(e: Entrada) -> bool:
        if e.revision.estado not in filtro.estados or e.tipo_estudio is None or e.retractado:
            return False
        if filtro.solo_alta and e.nivel != "alta":
            return False
        if filtro.consulta and filtro.consulta not in e.consultas:
            return False
        return not filtro.regla or any(filtro.regla in reglas_por_consulta.get(c, set()) for c in e.consultas)

    def clave(e: Entrada) -> tuple[int, int, int]:
        assert e.tipo_estudio is not None
        return (ORDEN_TIPOS.index(e.tipo_estudio), -(e.anio or 0), int(e.pmid))

    return sorted(filter(pasa, entradas), key=clave)


def ficha(e: Entrada, consultas: Sequence[Consulta], resumen: str | None, posicion: str) -> str:
    """Texto que se muestra de un candidato."""
    por_id = {c.id: c for c in consultas}
    reglas = sorted({r for c in e.consultas if c in por_id for r in por_id[c].reglas})
    busquedas = [por_id[c].descripcion if c in por_id else c for c in e.consultas]
    assert e.tipo_estudio is not None
    lineas = [
        "─" * ANCHO,
        f"{posicion}   {NOMBRE_TIPO[e.tipo_estudio]} · nivel {e.nivel} · {e.anio or 'año desconocido'}",
        "",
        *textwrap.wrap(e.titulo, ANCHO),
        f"{e.revista}" + ("" if e.idiomas == ("eng",) else f"   (idioma: {', '.join(e.idiomas)})"),
        f"https://pubmed.ncbi.nlm.nih.gov/{e.pmid}/" + (f"   doi:{e.doi}" if e.doi else ""),
        f"Reglas: {', '.join(reglas) or '—'}",
        *(f"Búsqueda: {b}" for b in busquedas),
    ]
    if e.revision.estado != "pendiente" or e.revision.nota:
        lineas.append(
            f"Revisión actual: {e.revision.estado} {e.revision.fecha or ''}  {e.revision.nota}".rstrip()
        )
    lineas.append("")
    if resumen:
        for parrafo in resumen.splitlines():
            lineas.extend(textwrap.wrap(parrafo, ANCHO) or [""])
    else:
        lineas.append("(Sin resumen en PubMed: abre el enlace para leer el artículo.)")
    return "\n".join(lineas)


@dataclass
class Resultado:
    revisados: int = 0
    salir: bool = False


def revisar(
    pendientes: Sequence[Entrada],
    entradas: dict[str, Entrada],
    consultas: Sequence[Consulta],
    resumenes: dict[str, str],
    *,
    hoy: str,
    leer: Callable[[str], str] = input,
    escribir: Callable[[str], None] = print,
    guardar: Callable[[dict[str, Entrada]], None] = lambda _: None,
) -> Resultado:
    """Recorre la cola. Cada decisión se guarda al momento con `guardar`."""
    resultado = Resultado()
    for i, entrada in enumerate(pendientes, start=1):
        nota = entrada.revision.nota
        escribir(ficha(entrada, consultas, resumenes.get(entrada.pmid), f"[{i}/{len(pendientes)}]"))
        while True:
            opcion = leer(f"\n{AYUDA}\n> ").strip().lower()
            if opcion in DECISIONES:
                entradas[entrada.pmid] = replace(entrada, revision=Revision(DECISIONES[opcion], hoy, nota))
                guardar(entradas)
                resultado.revisados += 1
                escribir(f"→ {DECISIONES[opcion]}")
                break
            if opcion == "n":
                nota = " ".join(leer("Nota: ").split())
                escribir("Nota apuntada; ahora decide [a], [d] o [l].")
            elif opcion == "s":
                break
            elif opcion == "q":
                resultado.salir = True
                return resultado
            else:
                escribir("No entiendo esa opción.")
    return resultado
