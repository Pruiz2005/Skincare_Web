import json
import urllib.parse

import pytest

from evidencia.buscar import buscar
from evidencia.consultas import Consulta, ErrorConsultas, leer_consultas
from evidencia.europepmc import ClienteEuropePMC, ErrorEuropePMC, construir_url, leer_busqueda
from evidencia.pubmed import ClientePubMed


def respuesta(resultados: list[object], total: int | None = None) -> bytes:
    n = len(resultados) if total is None else total
    return json.dumps({"hitCount": n, "resultList": {"result": resultados}}).encode()


def test_la_url_no_lleva_datos_personales() -> None:
    p = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(construir_url('TITLE:"urea"', 25)).query))
    assert p["query"] == 'TITLE:"urea"'
    assert p["pageSize"] == "25"
    assert "email" not in p


def test_solo_devuelve_lo_que_esta_en_pubmed() -> None:
    r = leer_busqueda(respuesta([{"id": "11", "source": "MED"}, {"id": "PMC9", "source": "PMC"}], 40))
    assert r.total == 40
    assert r.pmids == ["11"]


@pytest.mark.parametrize(
    "cuerpo",
    [
        b"<html>",
        b"[]",
        b'{"errMsg": "mal"}',
        b'{"hitCount": 1, "resultList": {}}',
        respuesta(["x"]),
        respuesta([{"id": "abc", "source": "MED"}]),
    ],
)
def test_rechaza_respuestas_inesperadas(cuerpo: bytes) -> None:
    with pytest.raises(ErrorEuropePMC):
        leer_busqueda(cuerpo)


def test_el_filtro_usa_la_sintaxis_de_europe_pmc() -> None:
    c = Consulta("x", "x", ("R01",), (), 'TITLE:"urea"', ("metaanalisis",), fuente="europepmc")
    assert c.termino_completo == (
        '(TITLE:"urea") AND (PUB_TYPE:"Meta-Analysis" OR PUB_TYPE:"Network Meta-Analysis") AND SRC:MED'
    )


def test_la_fuente_se_valida() -> None:
    toml = '[[consulta]]\nid = "x"\ndescripcion = "x"\nreglas = ["R01"]\ntermino = "x"\nfuente = "google"\n'
    with pytest.raises(ErrorConsultas, match="fuente"):
        leer_consultas(toml, reglas={"R01"}, ingredientes=set())


def test_busca_en_europe_pmc_y_no_en_pubmed() -> None:
    def pubmed(url: str) -> bytes:
        raise AssertionError(f"No debía pedir nada a PubMed: {url}")

    urls: list[str] = []

    def europepmc(url: str) -> bytes:
        urls.append(url)
        return respuesta([])

    c = Consulta("x", "x", ("R01",), (), "urea", fuente="europepmc")
    informe = buscar(ClientePubMed(pubmed), [c], {}, "2026-12-27", ClienteEuropePMC(europepmc))
    assert informe.encontrados == {"x": 0}
    assert len(urls) == 1
