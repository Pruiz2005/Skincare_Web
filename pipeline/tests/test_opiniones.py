import json
from pathlib import Path

import pytest

from opiniones import resumen as modulo_resumen
from opiniones.exportar import ARCHIVO_JSON, ARCHIVO_TS, ErrorCatalogo, a_json, generar_ts, leer_catalogo
from opiniones.resumen import Resumen, es_cuidado_facial, ingredientes_de, resumir
from opiniones.sephora import Descartes, ErrorDatos, ProductoSephora, leer_productos, leer_resenas

DATOS = Path(__file__).parent / "datos" / "sephora"


@pytest.fixture
def umbrales_bajos(monkeypatch: pytest.MonkeyPatch) -> None:
    """Los CSV de prueba son pequeños: se bajan los mínimos para ver las cifras."""
    monkeypatch.setattr(modulo_resumen, "MIN_PRODUCTOS_INGREDIENTE", 1)
    monkeypatch.setattr(modulo_resumen, "MIN_RESENAS", 1)
    monkeypatch.setattr(modulo_resumen, "MIN_RESENAS_PRODUCTO", 1)
    monkeypatch.setattr(modulo_resumen, "MIN_RESENAS_PIEL", 1)


def _resumen(catalogo: dict[str, list[str]] | None = None) -> tuple[Resumen, Descartes]:
    descartes = Descartes()
    productos = leer_productos(DATOS / "product_info.csv", descartes)
    resenas = leer_resenas([DATOS / "reviews_0-1.csv"], descartes)
    return resumir(productos, resenas, catalogo or {}), descartes


def test_lee_destacados_y_categorias() -> None:
    productos = leer_productos(DATOS / "product_info.csv", Descartes())
    assert productos["P1"].destacados == ("Niacinamide", "Vegan")
    assert productos["P4"].destacados == ()
    assert [pid for pid, p in productos.items() if es_cuidado_facial(p)] == ["P1", "P2", "P3", "P4"]


def test_ingrediente_destacado_o_en_el_nombre_pero_no_solo_en_el_inci() -> None:
    productos = leer_productos(DATOS / "product_info.csv", Descartes())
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


@pytest.mark.usefixtures("umbrales_bajos")
def test_cifras_por_ingrediente_sin_contar_dos_veces_el_mini() -> None:
    r, descartes = _resumen()
    assert descartes.resenas == 1  # nota 9
    assert r.resenas_leidas == 8
    assert r.ingredientes["niacinamida"] == {
        "productos": 1,  # el «Mini» es el mismo producto
        "resenas": 3,  # la reseña repetida en el Mini cuenta una vez
        "notaMedia": 3.7,
        "recomiendan": 50,  # de las 2 que contestan
        "porTipoPiel": {
            "seca": {"resenas": 1, "recomiendan": 0},
            "grasa": {"resenas": 1, "recomiendan": 100},
        },
    }
    assert set(r.ingredientes) == {"niacinamida", "ceramidas"}  # la mascarilla de labios no cuenta


@pytest.mark.usefixtures("umbrales_bajos")
def test_media_general_y_fechas() -> None:
    r, _ = _resumen()
    assert r.general["productos"] == 3
    assert r.general["resenas"] == 5
    assert r.general["recomiendan"] == 75
    assert (r.desde, r.hasta) == ("2018-03-03", "2022-07-09")


@pytest.mark.usefixtures("umbrales_bajos")
def test_cifras_de_productos_del_catalogo() -> None:
    r, _ = _resumen({"crema-de-la-app": ["P3"]})
    assert r.productos["crema-de-la-app"]["resenas"] == 1
    assert r.productos["crema-de-la-app"]["recomiendan"] == 100


def test_con_los_minimos_reales_no_se_muestran_cifras_poco_fiables() -> None:
    r, _ = _resumen({"crema-de-la-app": ["P3"]})
    assert r.ingredientes == {}
    assert r.productos == {}
    assert r.general["porTipoPiel"] == {}


def test_leer_catalogo(tmp_path: Path) -> None:
    ruta = tmp_path / "c.json"
    ruta.write_text(json.dumps({"_nota": "x", "app-1": ["P1", "P2"]}), encoding="utf-8")
    assert leer_catalogo(ruta) == {"app-1": ["P1", "P2"]}
    ruta.write_text(json.dumps({"app-1": ["no-es-un-id"]}), encoding="utf-8")
    with pytest.raises(ErrorCatalogo):
        leer_catalogo(ruta)


@pytest.mark.usefixtures("umbrales_bajos")
def test_el_json_no_guarda_textos_de_resenas() -> None:
    r, _ = _resumen()
    texto = json.dumps(a_json(r, "2026-12-22"), ensure_ascii=False)
    for frase in ("Me encanta", "Me irritó", "Hidrata"):
        assert frase not in texto


def test_el_ts_de_la_app_esta_al_dia() -> None:
    datos: object = json.loads(ARCHIVO_JSON.read_text(encoding="utf-8"))
    actual = ARCHIVO_TS.read_text(encoding="utf-8")
    assert actual == generar_ts(datos), "Ejecuta `python -m opiniones exportar`"


def test_producto_sephora_inmutable() -> None:
    p = ProductoSephora("P", "n", "m", "", (), "Skincare", "Cleansers", "")
    assert p.nombre == "n"
    with pytest.raises(AttributeError):
        p.nombre = "otro"  # type: ignore[misc]


def test_productos_que_comparten_casi_todas_sus_resenas_son_el_mismo() -> None:
    from opiniones.resumen import Familias
    from opiniones.sephora import Resena

    def p(pid: str, nombre: str) -> ProductoSephora:
        return ProductoSephora(pid, nombre, "Tatcha", "", (), "Skincare", "Cleansers", "")

    def r(huella: int, con_texto: bool = True) -> Resena:
        return Resena("x", 5, True, None, "2020-01-01", huella, con_texto)

    f = Familias()
    for h in range(6):  # el Mini tiene copiadas las 6 reseñas del normal
        f.anadir(p("P1", "The Rice Wash"), r(h))
        f.anadir(p("P2", "Mini Rice Wash"), r(h))
    f.anadir(p("P3", "Mini The Rice Wash"), r(100))  # mismo nombre sin «Mini»
    for h in range(200, 210):
        f.anadir(p("P4", "Camellia Oil"), r(h))
    f.anadir(p("P4", "Camellia Oil"), r(0))  # una reseña igual por casualidad: no basta
    f.anadir(p("P5", "Otro"), r(300, con_texto=False))
    f.anadir(p("P1", "The Rice Wash"), r(300, con_texto=False))  # sin texto: no se toma por copia
    assert f.contar(["P1", "P2", "P3", "P4", "P5"]) == 3
