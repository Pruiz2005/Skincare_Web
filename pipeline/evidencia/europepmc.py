"""Búsqueda en Europe PMC (EMBL-EBI), la segunda fuente de candidatos.

Solo se usa para encontrar artículos: devuelve PMID, y sus datos (tipo de
estudio, retractaciones…) se leen siempre de PubMed. Así cada estudio tiene una
única fuente de verdad. Lo que no está en PubMed no se propone.

Se identifica solo con el nombre de la herramienta: ningún correo ni dato personal.
"""

from __future__ import annotations

import json
import urllib.parse

from evidencia.pubmed import UN_DIA, ClienteHttp, ErrorPubMed, ResultadoBusqueda

URL_BUSQUEDA = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"


class ErrorEuropePMC(ErrorPubMed):
    """Europe PMC no ha respondido lo que se esperaba."""


def construir_url(termino: str, maximo: int) -> str:
    parametros = {
        "query": termino,
        "format": "json",
        "resultType": "idlist",
        "pageSize": str(maximo),
        "synonym": "false",
    }
    return f"{URL_BUSQUEDA}?{urllib.parse.urlencode(parametros)}"


class ClienteEuropePMC(ClienteHttp):
    def buscar(self, termino: str, *, maximo: int = 200, caducidad: float = UN_DIA) -> ResultadoBusqueda:
        """PMID de los artículos que cumplen la búsqueda, por orden de pertinencia."""
        return leer_busqueda(self._pedir(construir_url(termino, maximo), caducidad))


def leer_busqueda(cuerpo: bytes) -> ResultadoBusqueda:
    """Valida la respuesta JSON. Ignora los resultados que no son de PubMed (fuente distinta de MED)."""
    try:
        datos: object = json.loads(cuerpo)
    except json.JSONDecodeError as e:
        raise ErrorEuropePMC("Europe PMC no ha devuelto JSON") from e
    if not isinstance(datos, dict):
        raise ErrorEuropePMC("Europe PMC: respuesta inesperada")
    total = datos.get("hitCount")
    lista = datos.get("resultList")
    if not isinstance(total, int) or isinstance(total, bool) or not isinstance(lista, dict):
        raise ErrorEuropePMC(
            f"Europe PMC: respuesta sin resultados válidos ({datos.get('errMsg', 'sin detalle')})"
        )
    resultados = lista.get("result")
    if not isinstance(resultados, list):
        raise ErrorEuropePMC("Europe PMC: falta la lista de resultados")
    pmids: list[str] = []
    for r in resultados:
        if not isinstance(r, dict):
            raise ErrorEuropePMC("Europe PMC: resultado no válido")
        if r.get("source") != "MED":
            continue
        pmid = r.get("id")
        if not isinstance(pmid, str) or not pmid.isdigit():
            raise ErrorEuropePMC(f"Europe PMC: PMID no válido: {pmid!r}")
        pmids.append(pmid)
    return ResultadoBusqueda(total=total, pmids=pmids)
