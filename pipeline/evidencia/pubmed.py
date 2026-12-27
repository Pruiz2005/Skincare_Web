"""Cliente mínimo de las E-utilities de PubMed (NCBI).

- Como mucho 2 peticiones por segundo (el límite sin clave de API es 3).
- Se identifica solo con `tool=skincare-app`: ningún correo ni dato personal.
- Reintenta ante errores temporales (429, 5xx, fallos de red).
- Guarda las respuestas en una caché en disco con caducidad.
"""

from __future__ import annotations

import hashlib
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from collections.abc import Callable, Iterator, Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

URL_BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
HERRAMIENTA = "skincare-app"
INTERVALO_MINIMO = 0.5  # segundos entre peticiones → 2 por segundo
LOTE_MAXIMO = 200  # PMIDs por petición de efetch
REINTENTOS = 3

UN_DIA = 24 * 3600.0

Transporte = Callable[[str], bytes]
"""Hace una petición GET y devuelve el cuerpo. Lanza `ErrorTemporal` si conviene reintentar."""


class ErrorPubMed(Exception):
    """PubMed no ha respondido lo que se esperaba."""


class ErrorTemporal(ErrorPubMed):
    """Fallo que puede resolverse reintentando (429, 5xx, red)."""


def transporte_http(url: str, *, timeout: float = 30.0) -> bytes:
    """Transporte real con urllib."""
    peticion = urllib.request.Request(url, headers={"User-Agent": HERRAMIENTA})
    try:
        with urllib.request.urlopen(peticion, timeout=timeout) as respuesta:
            cuerpo: bytes = respuesta.read()
            return cuerpo
    except urllib.error.HTTPError as e:
        if e.code == 429 or e.code >= 500:
            raise ErrorTemporal(f"HTTP {e.code} en {url}") from e
        raise ErrorPubMed(f"HTTP {e.code} en {url}") from e
    except (urllib.error.URLError, TimeoutError) as e:
        raise ErrorTemporal(f"Fallo de red: {e}") from e


def construir_url(utilidad: str, parametros: dict[str, str]) -> str:
    """URL de una E-utility. Añade `tool` y nunca `email` ni `api_key`."""
    prohibidos = {"email", "api_key"} & parametros.keys()
    if prohibidos:
        raise ValueError(f"No se envían datos personales a PubMed: {sorted(prohibidos)}")
    consulta = urllib.parse.urlencode({**parametros, "tool": HERRAMIENTA})
    return f"{URL_BASE}{utilidad}.fcgi?{consulta}"


@dataclass
class Cache:
    """Caché de respuestas en disco: un archivo por URL."""

    carpeta: Path
    reloj: Callable[[], float] = time.time

    def _ruta(self, url: str) -> Path:
        return self.carpeta / f"{hashlib.sha256(url.encode()).hexdigest()}.bin"

    def leer(self, url: str, caducidad: float) -> bytes | None:
        ruta = self._ruta(url)
        if caducidad <= 0 or not ruta.exists():
            return None
        if self.reloj() - ruta.stat().st_mtime > caducidad:
            return None
        return ruta.read_bytes()

    def guardar(self, url: str, cuerpo: bytes) -> None:
        self.carpeta.mkdir(parents=True, exist_ok=True)
        self._ruta(url).write_bytes(cuerpo)


@dataclass
class ResultadoBusqueda:
    total: int
    pmids: list[str]


class ClienteHttp:
    """Peticiones GET con turnos, reintentos y caché. Lo comparten PubMed y Europe PMC."""

    def __init__(
        self,
        transporte: Transporte = transporte_http,
        cache: Cache | None = None,
        *,
        reloj: Callable[[], float] = time.monotonic,
        dormir: Callable[[float], None] = time.sleep,
    ) -> None:
        self._transporte = transporte
        self._cache = cache
        self._reloj = reloj
        self._dormir = dormir
        self._ultima: float | None = None
        self.peticiones = 0

    def _esperar_turno(self) -> None:
        if self._ultima is not None:
            espera = INTERVALO_MINIMO - (self._reloj() - self._ultima)
            if espera > 0:
                self._dormir(espera)
        self._ultima = self._reloj()

    def _pedir(self, url: str, caducidad: float) -> bytes:
        if self._cache is not None:
            guardado = self._cache.leer(url, caducidad)
            if guardado is not None:
                return guardado
        for intento in range(REINTENTOS + 1):
            self._esperar_turno()
            self.peticiones += 1
            try:
                cuerpo = self._transporte(url)
                break
            except ErrorTemporal:
                if intento == REINTENTOS:
                    raise
                self._dormir(2.0**intento)  # 1, 2, 4 segundos
        if self._cache is not None:
            self._cache.guardar(url, cuerpo)
        return cuerpo


class ClientePubMed(ClienteHttp):
    def buscar(
        self,
        termino: str,
        *,
        maximo: int = 200,
        orden: Literal["relevancia", "fecha"] = "relevancia",
        caducidad: float = UN_DIA,
    ) -> ResultadoBusqueda:
        """PMIDs que cumplen la búsqueda (esearch): los más pertinentes ("Best Match") o los más recientes."""
        parametros = {"db": "pubmed", "term": termino, "retmax": str(maximo), "retmode": "json"}
        parametros["sort"] = "relevance" if orden == "relevancia" else "pub_date"
        url = construir_url("esearch", parametros)
        return leer_esearch(self._pedir(url, caducidad))

    def descargar(self, pmids: Sequence[str], *, caducidad: float = 7 * UN_DIA) -> Iterator[bytes]:
        """XML de efetch de los artículos, en lotes de como mucho 200."""
        for pmid in pmids:
            if not pmid.isdigit():
                raise ValueError(f"PMID no válido: {pmid!r}")
        for inicio in range(0, len(pmids), LOTE_MAXIMO):
            lote = pmids[inicio : inicio + LOTE_MAXIMO]
            url = construir_url("efetch", {"db": "pubmed", "id": ",".join(lote), "retmode": "xml"})
            yield self._pedir(url, caducidad)


def leer_esearch(cuerpo: bytes) -> ResultadoBusqueda:
    """Valida la respuesta JSON de esearch."""
    try:
        datos: object = json.loads(cuerpo)
    except json.JSONDecodeError as e:
        raise ErrorPubMed("esearch no ha devuelto JSON") from e
    if not isinstance(datos, dict):
        raise ErrorPubMed("esearch: respuesta inesperada")
    resultado = datos.get("esearchresult")
    if not isinstance(resultado, dict):
        raise ErrorPubMed("esearch: falta esearchresult")
    if "ERROR" in resultado:
        raise ErrorPubMed(f"esearch: {resultado['ERROR']}")
    total = resultado.get("count")
    pmids = resultado.get("idlist")
    if not isinstance(total, str) or not total.isdigit():
        raise ErrorPubMed("esearch: count no válido")
    if not isinstance(pmids, list) or not all(isinstance(p, str) and p.isdigit() for p in pmids):
        raise ErrorPubMed("esearch: idlist no válida")
    return ResultadoBusqueda(total=int(total), pmids=[str(p) for p in pmids])
