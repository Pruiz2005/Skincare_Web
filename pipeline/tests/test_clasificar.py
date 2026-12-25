import re
from dataclasses import replace
from pathlib import Path
from typing import get_args

import pytest

from evidencia.articulo import Articulo, leer_articulos
from evidencia.clasificar import NIVEL_POR_TIPO, TIPOS_PUBMED, Nivel, clasificar

BASE = Articulo(
    pmid="1",
    titulo="Título",
    autores="Pérez A et al.",
    revista="Revista",
    anio=2020,
    doi=None,
    tipos=("Journal Article",),
    idiomas=("eng",),
    resumen="",
    retractado=False,
)


def con_tipos(*tipos: str) -> Articulo:
    return replace(BASE, tipos=("Journal Article", *tipos))


@pytest.mark.parametrize(
    ("tipos", "tipo", "nivel"),
    [
        (("Practice Guideline",), "guia", "alta"),
        (("Consensus Statement",), "guia", "alta"),  # p. ej. el consenso ROSCO sobre rosácea
        (("Meta-Analysis",), "metaanalisis", "alta"),
        (("Network Meta-Analysis", "Systematic Review"), "metaanalisis", "alta"),
        (("Systematic Review",), "revision-sistematica", "alta"),
        (("Randomized Controlled Trial", "Multicenter Study"), "ensayo-aleatorizado", "alta"),
        (("Review",), "revision", "moderada"),
        (("Scoping Review",), "revision", "moderada"),
        (("Review", "Randomized Controlled Trial"), "ensayo-aleatorizado", "alta"),
    ],
)
def test_clasifica_por_el_tipo_mas_fuerte(tipos: tuple[str, ...], tipo: str, nivel: str) -> None:
    c = clasificar(con_tipos(*tipos))
    assert (c.tipo, c.nivel) == (tipo, nivel)
    assert c.se_propone


@pytest.mark.parametrize(
    "tipos",
    [
        (),
        ("Case Reports",),
        ("Clinical Trial",),  # sin aleatorizar
        ("Comparative Study",),
        ("Comment", "Randomized Controlled Trial"),
        ("Letter",),
        ("Retraction of Publication",),
    ],
)
def test_no_propone_otros_tipos(tipos: tuple[str, ...]) -> None:
    c = clasificar(con_tipos(*tipos))
    assert not c.se_propone
    assert c.motivo


def test_un_retractado_nunca_se_propone() -> None:
    c = clasificar(replace(con_tipos("Meta-Analysis"), retractado=True))
    assert not c.se_propone
    assert c.motivo == "Artículo retractado"


def test_todos_los_tipos_tienen_nivel() -> None:
    assert {tipo for tipo, _ in TIPOS_PUBMED} == set(NIVEL_POR_TIPO)


def test_clasifica_la_muestra_real() -> None:
    muestra = (Path(__file__).parent / "datos" / "efetch_muestra.xml").read_bytes()
    resultado = {a.pmid: clasificar(a).tipo for a in leer_articulos(muestra)}
    assert resultado == {
        "27874885": "ensayo-aleatorizado",
        "39624444": None,  # caso clínico retractado
        "40707570": "metaanalisis",
        "41847993": "guia",
        "42901881": "revision",
    }


def test_los_niveles_son_los_de_las_reglas_de_la_app() -> None:
    regla_ts = (Path(__file__).parents[2] / "packages/contrato/src" / "evidencia.ts").read_text(
        encoding="utf-8"
    )
    union = regla_ts.split("export type NivelEvidencia =", 1)[1].split(";", 1)[0]
    niveles_ts = set(re.findall(r'"([a-z]+)"', union))
    assert niveles_ts == {"alta", "moderada", "consenso"}
    assert set(get_args(Nivel)) <= niveles_ts
