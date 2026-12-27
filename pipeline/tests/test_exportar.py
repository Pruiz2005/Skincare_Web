import json
import re
from dataclasses import replace
from typing import get_args

from evidencia import almacen
from evidencia.almacen import CorreccionIngredientes, Entrada, Limite, Revision
from evidencia.clasificar import TipoEstudio
from evidencia.consultas import RAIZ_APP, Consulta, leer_consultas
from evidencia.exportar import ARCHIVO_TS, cita, generar_ts

CONSULTAS = [
    Consulta("azelaico", "Azelaico", ("R13", "R09"), ("acido-azelaico",), "x"),
    Consulta("acne", "Acné", ("R08",), ("niacinamida", "acido-azelaico"), "y"),
]

BASE = Entrada(
    pmid="27874885",
    titulo="Azelaic acid foam for rosacea",
    autores="Draelos ZD et al.",
    revista="Cutis",
    anio=2016,
    doi=None,
    tipos=("Randomized Controlled Trial",),
    idiomas=("eng",),
    retractado=False,
    tipo_estudio="ensayo-aleatorizado",
    nivel="alta",
    consultas=("acne", "azelaico"),
    encontrado="2026-12-21",
    comprobado="2026-12-21",
)
ACEPTADA = replace(BASE, revision=Revision("aceptado", "2026-12-22", "nota interna"))


def datos(ts: str) -> list[dict[str, object]]:
    lista: list[dict[str, object]] = json.loads(
        ts.split("export const ESTUDIOS: readonly Estudio[] = ", 1)[1][:-2]
    )
    return lista


def test_exporta_solo_los_aceptados_y_no_retractados() -> None:
    entradas = [
        ACEPTADA,
        replace(BASE, pmid="2"),  # pendiente
        replace(ACEPTADA, pmid="3", revision=Revision("descartado", "2026-12-22")),
        replace(ACEPTADA, pmid="4", retractado=True),
        replace(ACEPTADA, pmid="5", revision=Revision("aplazado", "2026-12-22")),
    ]
    assert [d["pmid"] for d in datos(generar_ts(entradas, CONSULTAS))] == ["27874885"]


def test_reglas_e_ingredientes_salen_de_las_busquedas() -> None:
    [estudio] = datos(generar_ts([ACEPTADA], CONSULTAS))
    assert estudio == {
        "pmid": "27874885",
        "cita": "Draelos ZD et al. Azelaic acid foam for rosacea. Cutis. 2016.",
        "doi": None,
        "anio": 2016,
        "tipo": "ensayo-aleatorizado",
        "nivel": "alta",
        "reglas": ["R08", "R09", "R13"],
        "ingredientes": ["acido-azelaico", "niacinamida"],
        "limite": None,
        "revisado": "2026-12-22",
        "comprobado": "2026-12-21",
    }


def test_la_correccion_manda_sobre_los_ingredientes_de_las_busquedas() -> None:
    def exportados(*corregidos: str) -> object:
        correccion = CorreccionIngredientes(corregidos, "2026-12-22", "motivo interno")
        ts = generar_ts([replace(ACEPTADA, correccion=correccion)], CONSULTAS)
        assert "motivo interno" not in ts
        [estudio] = datos(ts)
        assert estudio["reglas"] == ["R08", "R09", "R13"]  # las reglas no cambian
        return estudio["ingredientes"]

    assert exportados("zinc", "acido-azelaico") == ["acido-azelaico", "zinc"]
    assert exportados() == []


def test_la_nota_interna_no_llega_a_la_app() -> None:
    assert "nota interna" not in generar_ts([ACEPTADA], CONSULTAS)


def test_cita_sin_autor_ni_ano() -> None:
    assert cita(replace(BASE, autores="", anio=None, titulo="¿Funciona?")) == "¿Funciona? Cutis."


def test_el_archivo_de_la_app_esta_al_dia() -> None:
    esperado = generar_ts(almacen.cargar().values(), leer_consultas())
    assert ARCHIVO_TS.read_text(encoding="utf-8") == esperado, "Ejecuta: python -m evidencia exportar"


def test_los_tipos_de_estudio_coinciden_con_typescript() -> None:
    ts = (RAIZ_APP / "packages/contrato/src" / "evidencia.ts").read_text(encoding="utf-8")
    lista = ts.split("export const TIPOS_ESTUDIO = [", 1)[1].split("]", 1)[0]
    assert tuple(re.findall(r'"([a-z-]+)"', lista)) == get_args(TipoEstudio)


def test_el_limite_se_exporta_aparte_de_los_ingredientes() -> None:
    limite = Limite(("niacinamida",), "Las pruebas son flojas.", "2026-12-27")
    correccion = CorreccionIngredientes(("acido-azelaico",), "2026-12-27", "motivo interno")
    [estudio] = datos(generar_ts([replace(ACEPTADA, correccion=correccion, limite=limite)], CONSULTAS))
    assert estudio["ingredientes"] == ["acido-azelaico"]
    assert estudio["limite"] == {"ingredientes": ["niacinamida"], "texto": "Las pruebas son flojas."}
