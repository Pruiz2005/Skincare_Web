import json
from dataclasses import replace
from pathlib import Path

import pytest

from opiniones.exportar import (
    ARCHIVO_ELEGIDAS,
    ARCHIVO_JSON,
    ARCHIVO_TS,
    ErrorCatalogo,
    generar_ts,
    leer_catalogo,
)
from opiniones.ingredientes import ingredientes_de
from opiniones.seleccion import Elegida, ErrorSeleccion, leer_elegidas, nombre_completo, preparar
from opiniones.sephora import Descartes, ErrorDatos, ProductoSephora, leer_productos, leer_resenas

DATOS = Path(__file__).parent / "datos" / "sephora"
PROPIA = Elegida("limpiador-app", "P4", None, "Limpia bien", "Limpia bien")
DE_OTRO = Elegida("serum-app", "P1", "niacinamida", "Me irritó", "Me irritó")


def _preparar(*elegidas: Elegida) -> list[dict[str, object]]:
    productos = leer_productos(DATOS / "product_info.csv", Descartes())
    resenas = leer_resenas([DATOS / "reviews_0-1.csv"], Descartes())
    return preparar(elegidas, productos, resenas, {"limpiador-app": ["P4"]})


def test_ingrediente_destacado_o_en_el_nombre_pero_no_solo_en_el_inci() -> None:
    productos = leer_productos(DATOS / "product_info.csv", Descartes())
    assert productos["P1"].destacados == ("Niacinamide", "Vegan")
    assert productos["P4"].destacados == ()
    assert ingredientes_de(productos["P1"]) == {"niacinamida"}  # destacado por Sephora
    assert ingredientes_de(productos["P4"]) == {"ceramidas"}  # en el nombre
    assert ingredientes_de(productos["P3"]) == set()  # solo en la lista INCI: no cuenta


def test_destacados_mal_escritos_descartan_el_producto(tmp_path: Path) -> None:
    ruta = tmp_path / "product_info.csv"
    contenido = (DATOS / "product_info.csv").read_text(encoding="utf-8")
    ruta.write_text(contenido.replace("\"['Hydrating']\"", "\"__import__('os')\""), encoding="utf-8")
    descartes = Descartes()
    productos = leer_productos(ruta, descartes)
    assert "P3" not in productos
    assert descartes.productos == 1


def test_faltan_columnas(tmp_path: Path) -> None:
    ruta = tmp_path / "reviews_x.csv"
    ruta.write_text("product_id,rating\nP1,5\n", encoding="utf-8")
    with pytest.raises(ErrorDatos, match="faltan columnas"):
        list(leer_resenas([ruta], Descartes()))


def test_las_resenas_no_validas_se_descartan() -> None:
    descartes = Descartes()
    assert len(list(leer_resenas([DATOS / "reviews_0-1.csv"], descartes))) == 8
    assert descartes.resenas == 1  # nota 9


def test_prepara_opiniones_propias_y_de_otro_producto() -> None:
    propia, otra = _preparar(PROPIA, DE_OTRO)
    assert propia["ingrediente"] is None
    assert (propia["tipoPiel"], propia["estrellas"], propia["fecha"]) == ("normal", 5, "2018-03-03")
    assert (otra["sobre"], otra["ingrediente"]) == ("Marca A Glow Serum", "niacinamida")
    assert otra["tipoPiel"] == "seca"


@pytest.mark.parametrize(
    ("elegida", "error"),
    [
        (replace(DE_OTRO, original="Me irritó mucho"), "está en 0 reseñas"),
        (replace(DE_OTRO, sephora="P2"), "está en 0 reseñas"),  # la reseña es de otro producto
        (replace(DE_OTRO, sephora="P99"), "no está en product_info"),
        (replace(DE_OTRO, ingrediente="retinoide"), "no destaca"),
        (replace(DE_OTRO, ingrediente=None), "no es el mismo producto"),
    ],
)
def test_rechaza_lo_que_no_coincide_con_las_resenas(elegida: Elegida, error: str) -> None:
    with pytest.raises(ErrorSeleccion, match=error):
        _preparar(PROPIA, elegida)


def test_no_se_repite_una_resena() -> None:
    with pytest.raises(ErrorSeleccion, match="ya se usa"):
        _preparar(DE_OTRO, replace(DE_OTRO, producto="otro-serum"))


def test_leer_elegidas_valida_campos_y_longitud() -> None:
    buena = {"producto": "a", "sephora": "P1", "ingrediente": None, "original": "ok", "traduccion": "bien"}
    assert leer_elegidas([buena]) == [Elegida("a", "P1", None, "ok", "bien")]
    with pytest.raises(ErrorSeleccion, match="traduccion"):
        leer_elegidas([{**buena, "traduccion": " "}])
    with pytest.raises(ErrorSeleccion, match="palabras"):
        leer_elegidas([{**buena, "original": "a " * 26}])


def test_nombre_sin_repetir_la_marca() -> None:
    p = ProductoSephora("P", "Estee Lauder Serum", "Estée Lauder", "", (), "Skincare", "", "")
    assert nombre_completo(p) == "Estée Lauder Serum"
    assert nombre_completo(replace(p, nombre="Serum")) == "Estée Lauder Serum"


def test_leer_catalogo(tmp_path: Path) -> None:
    ruta = tmp_path / "c.json"
    ruta.write_text(json.dumps({"_nota": "x", "app-1": ["P1", "P2"]}), encoding="utf-8")
    assert leer_catalogo(ruta) == {"app-1": ["P1", "P2"]}
    ruta.write_text(json.dumps({"app-1": ["no-es-un-id"]}), encoding="utf-8")
    with pytest.raises(ErrorCatalogo):
        leer_catalogo(ruta)


def test_los_archivos_generados_estan_al_dia() -> None:
    datos = json.loads(ARCHIVO_JSON.read_text(encoding="utf-8"))
    elegidas = leer_elegidas(json.loads(ARCHIVO_ELEGIDAS.read_text(encoding="utf-8")))
    campos = ("producto", "sephora", "ingrediente", "original", "traduccion")
    assert [Elegida(*(o[c] for c in campos)) for o in datos["opiniones"]] == elegidas, (
        "Ejecuta `python -m opiniones preparar`"
    )
    actual = ARCHIVO_TS.read_text(encoding="utf-8")
    assert actual == generar_ts(datos), "Ejecuta `python -m opiniones exportar`"
