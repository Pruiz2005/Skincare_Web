import pytest

from evidencia.consultas import (
    FILTRO_HUMANOS,
    ErrorConsultas,
    ingredientes_de_la_app,
    leer_consultas,
    reglas_de_la_app,
)


def test_las_consultas_del_proyecto_son_validas() -> None:
    consultas = leer_consultas()
    assert len(consultas) >= 15
    for c in consultas:
        # Europe PMC no tiene ese filtro: ahí se exige que el artículo esté en PubMed.
        filtro = FILTRO_HUMANOS if c.fuente == "pubmed" else "SRC:MED"
        assert filtro in c.termino_completo, c.id


def test_lee_las_reglas_e_ingredientes_de_la_app() -> None:
    assert {f"R{n:02d}" for n in range(1, 22)} <= reglas_de_la_app()
    assert {"retinoide", "acido-azelaico", "filtros-solares"} <= ingredientes_de_la_app()


def test_todas_las_reglas_tienen_alguna_busqueda() -> None:
    # También las de consenso: si aparecen estudios, la regla puede subir de nivel.
    cubiertas = {r for c in leer_consultas() for r in c.reglas}
    assert reglas_de_la_app() == cubiertas


BASE = {"reglas": {"R01"}, "ingredientes": {"retinoide"}}


def toml(cuerpo: str) -> str:
    return "[[consulta]]\n" + cuerpo


VALIDA = 'id = "a"\ndescripcion = "d"\nreglas = ["R01"]\ningredientes = ["retinoide"]\ntermino = "x[tiab]"\n'


def test_acepta_una_consulta_valida() -> None:
    [c] = leer_consultas(toml(VALIDA), **BASE)
    assert c.termino_completo.startswith('(x[tiab]) AND ("Consensus Development Conference"[pt]')
    assert '"Randomized Controlled Trial"[pt]' in c.termino_completo
    assert c.maximo == 25


def test_se_pueden_limitar_los_tipos_y_el_maximo() -> None:
    [c] = leer_consultas(toml(VALIDA + 'tipos = ["metaanalisis", "guia"]\nmaximo = 10\n'), **BASE)
    assert c.tipos == ("guia", "metaanalisis")
    assert '"Meta-Analysis"[pt]' in c.termino_completo
    assert '"Network Meta-Analysis"[pt]' in c.termino_completo
    assert '"Randomized Controlled Trial"[pt]' not in c.termino_completo
    assert c.maximo == 10


@pytest.mark.parametrize(
    ("contenido", "mensaje"),
    [
        ("", "ninguna"),
        ("[[consulta]\n", "TOML"),
        (toml(VALIDA.replace('"R01"', '"R99"')), "reglas que no existen"),
        (toml(VALIDA.replace('"retinoide"', '"oro"')), "ingredientes que no existen"),
        (toml(VALIDA.replace('reglas = ["R01"]', "reglas = []")), "al menos una regla"),
        (toml(VALIDA.replace('id = "a"', 'id = "A b"')), "minúsculas"),
        (toml(VALIDA.replace('termino = "x[tiab]"', 'termino = " "')), "termino"),
        (toml(VALIDA + 'extra = "?"\n'), "desconocidos"),
        (toml(VALIDA + 'tipos = ["opinion"]\n'), "tipos"),
        (toml(VALIDA + "tipos = []\n"), "tipos"),
        (toml(VALIDA + "maximo = 0\n"), "maximo"),
        (toml(VALIDA + "maximo = true\n"), "maximo"),
        (toml(VALIDA) + toml(VALIDA), "repetido"),
    ],
)
def test_rechaza_consultas_con_errores(contenido: str, mensaje: str) -> None:
    with pytest.raises(ErrorConsultas, match=mensaje):
        leer_consultas(contenido, **BASE)
