"""Comando `exportar`: genera apps/api/src/datos/evidencia.ts con los estudios aceptados."""

from __future__ import annotations

import json
from collections.abc import Iterable, Sequence

from evidencia.almacen import Entrada
from evidencia.consultas import RAIZ_APP, Consulta

ARCHIVO_TS = RAIZ_APP / "apps/api/src/datos" / "evidencia.ts"

CABECERA = """\
// ARCHIVO GENERADO por `python -m evidencia exportar` (pipeline/). No editar a mano:
// los cambios se hacen revisando en pipeline/datos/evidencia.json.
// Solo incluye estudios aceptados en la revisión y no retractados.
// Fuente de los datos: PubMed (NCBI); algunos se encontraron con Europe PMC.
// Sin resúmenes: pueden tener copyright.
import type { Estudio } from "@skincare/contrato";

export const ESTUDIOS: readonly Estudio[] = """


def _con_punto(texto: str) -> str:
    return texto if not texto or texto.endswith((".", "?", "!")) else f"{texto}."


def cita(e: Entrada) -> str:
    """ "Hughes MC et al. Título. Revista. 2013." """
    partes = [_con_punto(e.autores), _con_punto(e.titulo), _con_punto(e.revista)]
    if e.anio:
        partes.append(f"{e.anio}.")
    return " ".join(p for p in partes if p)


def ingredientes(e: Entrada, consultas: Sequence[Consulta]) -> list[str]:
    """Los corregidos a mano o, si no hay corrección, los que estudian sus búsquedas."""
    if e.correccion is not None:
        return sorted(e.correccion.ingredientes)
    return sorted({i for c in consultas if c.id in e.consultas for i in c.ingredientes})


def estudio(e: Entrada, consultas: Sequence[Consulta]) -> dict[str, object]:
    por_id = {c.id: c for c in consultas}
    usadas = [por_id[c] for c in e.consultas if c in por_id]
    return {
        "pmid": e.pmid,
        "cita": cita(e),
        "doi": e.doi,
        "anio": e.anio,
        "tipo": e.tipo_estudio,
        "nivel": e.nivel,
        "reglas": sorted({r for c in usadas for r in c.reglas}, key=lambda r: int(r[1:])),
        "ingredientes": ingredientes(e, consultas),
        "limite": None
        if e.limite is None
        else {"ingredientes": sorted(e.limite.ingredientes), "texto": e.limite.texto},
        "revisado": e.revision.fecha,
        "comprobado": e.comprobado,
    }


def generar_ts(entradas: Iterable[Entrada], consultas: Sequence[Consulta]) -> str:
    aceptadas = sorted((e for e in entradas if e.en_la_app), key=lambda e: int(e.pmid))
    datos = [estudio(e, consultas) for e in aceptadas]
    return CABECERA + json.dumps(datos, ensure_ascii=False, indent=2) + ";\n"
