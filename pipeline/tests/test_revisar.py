from dataclasses import replace
from pathlib import Path

import pytest

from evidencia import __main__, almacen
from evidencia.almacen import CorreccionIngredientes, Entrada, Estado, Revision
from evidencia.clasificar import Nivel, TipoEstudio
from evidencia.consultas import Consulta
from evidencia.revisar import Filtro, cola, ficha, leer_ingredientes, revisar

CONSULTAS = [
    Consulta("azelaico", "Ácido azelaico en rosácea", ("R09", "R13"), ("acido-azelaico",), "x"),
    Consulta("retinoides", "Retinoides", ("R10",), ("retinoide",), "y"),
]


VALIDOS = {"acido-azelaico", "retinoide", "zinc"}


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
        validos=VALIDOS,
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
        validos=VALIDOS,
        leer=lambda _: next(respuestas),
        escribir=lambda _: None,
    )
    assert resultado.salir
    assert resultado.revisados == 1
    assert entradas["4"].revision.estado == "aceptado"
    assert entradas["3"].revision.estado == "pendiente"


def test_leer_ingredientes() -> None:
    assert leer_ingredientes(" Zinc, acido-azelaico,", VALIDOS) == ("acido-azelaico", "zinc")
    assert leer_ingredientes("ninguno", VALIDOS) == ()
    for malo in ("oro", "zinc, oro", " , "):
        with pytest.raises(ValueError):
            leer_ingredientes(malo, VALIDOS)


def test_corrige_ingredientes_al_revisar_y_lo_guarda_al_momento() -> None:
    entradas = base()
    respuestas = iter(
        ["i", "oro", "i", "", "i", "zinc", " Solo  zinc ", "a", "i", "ninguno", "Lista", "s", "q"]
    )
    guardados: list[CorreccionIngredientes | None] = []
    revisar(
        cola(entradas.values(), CONSULTAS, Filtro()),
        entradas,
        CONSULTAS,
        {},
        hoy="2026-12-22",
        validos=VALIDOS,
        leer=lambda _: next(respuestas),
        escribir=lambda _: None,
        guardar=lambda e: guardados.append(e["4"].correccion),
    )
    corregida = CorreccionIngredientes(("zinc",), "2026-12-22", "Solo zinc")
    assert guardados[0] == corregida
    assert entradas["4"].correccion == corregida  # decidir después no la borra
    assert entradas["4"].revision.estado == "aceptado"
    assert entradas["3"].correccion == CorreccionIngredientes((), "2026-12-22", "Lista")
    assert entradas["3"].revision.estado == "pendiente"
    assert "Ingredientes: zinc   (corregidos: Solo zinc)" in ficha(entradas["4"], CONSULTAS, None, "")
    assert "Ingredientes: acido-azelaico\n" in ficha(entradas["2"], CONSULTAS, None, "")


def test_comando_ingredientes(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    archivo = tmp_path / "evidencia.json"
    almacen.guardar(base(), archivo)
    cargar, guardar = almacen.cargar, almacen.guardar
    monkeypatch.setattr(almacen, "cargar", lambda: cargar(archivo))
    monkeypatch.setattr(almacen, "guardar", lambda e: guardar(e, archivo))

    assert __main__.main(["ingredientes", "1", "2", "--son", "urea,zinc", "--nota", "Evalúa ambos"]) == 0
    for pmid in ("1", "2"):
        correccion = cargar(archivo)[pmid].correccion
        assert correccion is not None
        assert (correccion.ingredientes, correccion.nota) == (("urea", "zinc"), "Evalúa ambos")
    assert __main__.main(["ingredientes", "1", "--automatico"]) == 0
    assert cargar(archivo)["1"].correccion is None

    antes = archivo.read_text(encoding="utf-8")
    assert __main__.main(["ingredientes", "2", "--son", "ninguno"]) == 2  # falta el motivo
    assert __main__.main(["ingredientes", "2", "--son", "oro", "--nota", "x"]) == 2
    assert __main__.main(["ingredientes", "99", "--son", "zinc", "--nota", "x"]) == 2
    assert archivo.read_text(encoding="utf-8") == antes
