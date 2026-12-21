from dataclasses import replace

from evidencia.almacen import Entrada, Estado, Revision
from evidencia.clasificar import Nivel, TipoEstudio
from evidencia.consultas import Consulta
from evidencia.revisar import Filtro, cola, ficha, revisar

CONSULTAS = [
    Consulta("azelaico", "Ácido azelaico en rosácea", ("R09", "R13"), ("acido-azelaico",), "x"),
    Consulta("retinoides", "Retinoides", ("R10",), ("retinoide",), "y"),
]


def entrada(pmid: str, tipo: TipoEstudio, nivel: Nivel, anio: int, consultas: tuple[str, ...]) -> Entrada:
    return Entrada(
        pmid=pmid,
        titulo=f"Artículo {pmid}",
        autores="Pérez A",
        revista="J Dermatol",
        anio=anio,
        doi=None,
        tipos=(),
        idiomas=("eng",),
        retractado=False,
        tipo_estudio=tipo,
        nivel=nivel,
        consultas=consultas,
        encontrado="2026-12-21",
        comprobado="2026-12-21",
    )


def base() -> dict[str, Entrada]:
    lista = [
        entrada("1", "revision", "moderada", 2025, ("azelaico",)),
        entrada("2", "ensayo-aleatorizado", "alta", 2010, ("azelaico",)),
        entrada("3", "ensayo-aleatorizado", "alta", 2020, ("retinoides",)),
        entrada("4", "guia", "alta", 2015, ("azelaico", "retinoides")),
        replace(entrada("5", "metaanalisis", "alta", 2024, ("azelaico",)), retractado=True),
        replace(
            entrada("6", "guia", "alta", 2026, ("retinoides",)), revision=Revision("aceptado", "2026-12-20")
        ),
    ]
    return {e.pmid: e for e in lista}


def pmids(lista: list[Entrada]) -> list[str]:
    return [e.pmid for e in lista]


def test_ordena_por_tipo_de_estudio_y_luego_por_ano() -> None:
    assert pmids(cola(base().values(), CONSULTAS, Filtro())) == ["4", "3", "2", "1"]


def test_filtra_por_regla_consulta_nivel_y_estado() -> None:
    entradas = base().values()
    assert pmids(cola(entradas, CONSULTAS, Filtro(regla="R10"))) == ["4", "3"]
    assert pmids(cola(entradas, CONSULTAS, Filtro(consulta="azelaico", solo_alta=True))) == ["4", "2"]
    assert pmids(cola(entradas, CONSULTAS, Filtro(estados=frozenset({"aceptado"})))) == ["6"]


def test_nunca_propone_un_retractado() -> None:
    todos: frozenset[Estado] = frozenset({"pendiente", "aceptado", "descartado", "aplazado"})
    assert "5" not in pmids(cola(base().values(), CONSULTAS, Filtro(estados=todos)))


def test_la_ficha_muestra_reglas_enlace_y_resumen() -> None:
    texto = ficha(base()["4"], CONSULTAS, "OBJETIVO: algo.\nRESULTADOS: mejora.", "[1/4]")
    assert "Guía clínica · nivel alta · 2015" in texto
    assert "Reglas: R09, R10, R13" in texto
    assert "https://pubmed.ncbi.nlm.nih.gov/4/" in texto
    assert "RESULTADOS: mejora." in texto
    assert "Sin resumen" in ficha(base()["4"], CONSULTAS, None, "[1/4]")


def test_revisa_con_notas_y_guarda_tras_cada_decision() -> None:
    entradas = base()
    respuestas = iter(["?", "n", "  Ensayo   pequeño ", "a", "s", "l", "d"])
    guardados: list[dict[str, Revision]] = []
    resultado = revisar(
        cola(entradas.values(), CONSULTAS, Filtro()),
        entradas,
        CONSULTAS,
        {},
        hoy="2026-12-22",
        leer=lambda _: next(respuestas),
        escribir=lambda _: None,
        guardar=lambda e: guardados.append({p: x.revision for p, x in e.items()}),
    )
    assert resultado.revisados == 3
    assert not resultado.salir
    assert entradas["4"].revision == Revision("aceptado", "2026-12-22", "Ensayo pequeño")
    assert entradas["3"].revision.estado == "pendiente"  # saltado
    assert entradas["2"].revision == Revision("aplazado", "2026-12-22", "")
    assert entradas["1"].revision.estado == "descartado"
    assert len(guardados) == 3
    assert guardados[0]["4"].estado == "aceptado"


def test_salir_no_pierde_lo_ya_revisado() -> None:
    entradas = base()
    respuestas = iter(["a", "q"])
    resultado = revisar(
        cola(entradas.values(), CONSULTAS, Filtro()),
        entradas,
        CONSULTAS,
        {},
        hoy="2026-12-22",
        leer=lambda _: next(respuestas),
        escribir=lambda _: None,
    )
    assert resultado.salir
    assert resultado.revisados == 1
    assert entradas["4"].revision.estado == "aceptado"
    assert entradas["3"].revision.estado == "pendiente"
