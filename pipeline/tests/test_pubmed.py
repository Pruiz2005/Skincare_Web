import json
import time
import urllib.parse
from pathlib import Path

import pytest

from evidencia.pubmed import (
    Cache,
    ClientePubMed,
    ErrorPubMed,
    ErrorTemporal,
    construir_url,
    leer_esearch,
)


def esearch(pmids: list[str], total: int | None = None) -> bytes:
    cuerpo = {"esearchresult": {"count": str(total if total is not None else len(pmids)), "idlist": pmids}}
    return json.dumps(cuerpo).encode()


class Reloj:
    """Reloj falso: `dormir` hace avanzar el tiempo sin esperar de verdad."""

    def __init__(self) -> None:
        self.ahora = 1000.0
        self.esperas: list[float] = []

    def __call__(self) -> float:
        return self.ahora

    def dormir(self, segundos: float) -> None:
        self.esperas.append(segundos)
        self.ahora += segundos


class Transporte:
    def __init__(self, respuestas: list[bytes | Exception]) -> None:
        self.respuestas = respuestas
        self.urls: list[str] = []

    def __call__(self, url: str) -> bytes:
        self.urls.append(url)
        r = self.respuestas.pop(0)
        if isinstance(r, Exception):
            raise r
        return r


def sin_esperas(t: Transporte, cache: Cache | None = None) -> ClientePubMed:
    reloj = Reloj()
    return ClientePubMed(t, cache, reloj=reloj, dormir=reloj.dormir)


def parametros(url: str) -> dict[str, str]:
    return dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(url).query))


def test_la_url_se_identifica_solo_con_el_nombre_de_la_herramienta() -> None:
    p = parametros(construir_url("esearch", {"db": "pubmed", "term": "retinol"}))
    assert p["tool"] == "skincare-app"
    assert "email" not in p
    assert "api_key" not in p


def test_no_deja_enviar_correo_ni_clave() -> None:
    with pytest.raises(ValueError, match="datos personales"):
        construir_url("esearch", {"term": "x", "email": "alguien@example.com"})


def test_buscar_devuelve_los_pmids() -> None:
    t = Transporte([esearch(["3", "2"], total=40)])
    r = sin_esperas(t).buscar("retinol AND photoaging", maximo=2)
    assert r.total == 40
    assert r.pmids == ["3", "2"]
    p = parametros(t.urls[0])
    assert p["term"] == "retinol AND photoaging"
    assert p["retmax"] == "2"
    assert p["sort"] == "relevance"


def test_respeta_el_limite_de_dos_peticiones_por_segundo() -> None:
    reloj = Reloj()
    t = Transporte([esearch([]), esearch([]), esearch([])])
    cliente = ClientePubMed(t, reloj=reloj, dormir=reloj.dormir)
    for termino in ["a", "b", "c"]:
        cliente.buscar(termino)
    assert reloj.esperas == [0.5, 0.5]


def test_reintenta_los_errores_temporales() -> None:
    reloj = Reloj()
    t = Transporte([ErrorTemporal("HTTP 429"), ErrorTemporal("HTTP 503"), esearch(["1"])])
    cliente = ClientePubMed(t, reloj=reloj, dormir=reloj.dormir)
    assert cliente.buscar("x").pmids == ["1"]
    assert cliente.peticiones == 3


def test_se_rinde_tras_varios_reintentos() -> None:
    reloj = Reloj()
    t = Transporte([ErrorTemporal("caído")] * 4)
    with pytest.raises(ErrorTemporal):
        ClientePubMed(t, reloj=reloj, dormir=reloj.dormir).buscar("x")


def test_no_reintenta_los_errores_definitivos() -> None:
    t = Transporte([ErrorPubMed("HTTP 400"), esearch(["1"])])
    with pytest.raises(ErrorPubMed, match="400"):
        sin_esperas(t).buscar("x")
    assert len(t.urls) == 1


def test_la_cache_evita_repetir_peticiones(tmp_path: Path) -> None:
    t = Transporte([esearch(["1"]), esearch(["2"])])
    cliente = sin_esperas(t, Cache(tmp_path))
    assert cliente.buscar("x").pmids == ["1"]
    assert cliente.buscar("x").pmids == ["1"]  # desde la caché
    assert len(t.urls) == 1
    assert cliente.buscar("x", caducidad=0).pmids == ["2"]  # caducidad 0: siempre a la red


def test_la_cache_caduca(tmp_path: Path) -> None:
    t = Transporte([esearch(["1"]), esearch(["2"])])
    sin_esperas(t, Cache(tmp_path)).buscar("x")
    dentro_de_un_anio = Cache(tmp_path, reloj=lambda: time.time() + 365 * 24 * 3600)
    assert sin_esperas(t, dentro_de_un_anio).buscar("x").pmids == ["2"]


def test_descarga_en_lotes_de_200() -> None:
    t = Transporte([b"<a/>", b"<b/>"])
    pmids = [str(i) for i in range(1, 251)]
    assert list(sin_esperas(t).descargar(pmids)) == [b"<a/>", b"<b/>"]
    assert [len(parametros(u)["id"].split(",")) for u in t.urls] == [200, 50]


def test_rechaza_pmids_no_numericos() -> None:
    with pytest.raises(ValueError, match="PMID"):
        list(ClientePubMed(Transporte([])).descargar(["123", "1;DROP"]))


@pytest.mark.parametrize(
    "cuerpo",
    [
        b"no es json",
        b"[]",
        b'{"esearchresult": {"ERROR": "Invalid query"}}',
        b'{"esearchresult": {"count": "2", "idlist": ["1", 2]}}',
    ],
)
def test_leer_esearch_rechaza_respuestas_invalidas(cuerpo: bytes) -> None:
    with pytest.raises(ErrorPubMed):
        leer_esearch(cuerpo)
