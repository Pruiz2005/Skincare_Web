"""Lectura del XML de efetch de PubMed.

Se usa `xml.etree.ElementTree` de la biblioteca estándar. Su analizador (expat)
no resuelve entidades externas y limita la expansión de entidades, así que es
seguro con XML de terceros.
"""

from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass

from evidencia.pubmed import ErrorPubMed

TIPO_RETRACTADO = "Retracted Publication"


@dataclass(frozen=True)
class Articulo:
    pmid: str
    titulo: str
    autores: str
    """Como en las citas: "Hughes MC et al." (vacío si PubMed no tiene autores)."""
    revista: str
    anio: int | None
    doi: str | None
    tipos: tuple[str, ...]
    """Tipos de publicación que asigna PubMed (p. ej. "Randomized Controlled Trial")."""
    idiomas: tuple[str, ...]
    resumen: str
    """Puede tener copyright de la editorial: no se guarda en git."""
    retractado: bool


def _texto(elemento: ET.Element | None) -> str:
    """Texto de un elemento, incluido el de etiquetas internas como <i>, sin espacios de más."""
    if elemento is None:
        return ""
    return " ".join("".join(elemento.itertext()).split())


def _anio(cita: ET.Element) -> int | None:
    fecha = cita.find("Article/Journal/JournalIssue/PubDate")
    if fecha is not None:
        texto = fecha.findtext("Year") or fecha.findtext("MedlineDate") or ""
        encontrado = re.search(r"\b(1[89]|20)\d{2}\b", texto)
        if encontrado:
            return int(encontrado.group())
    fecha_electronica = cita.findtext("Article/ArticleDate/Year")
    return int(fecha_electronica) if fecha_electronica and fecha_electronica.isdigit() else None


def _doi(articulo: ET.Element) -> str | None:
    for ruta in ("PubmedData/ArticleIdList/ArticleId", "MedlineCitation/Article/ELocationID"):
        for e in articulo.iterfind(ruta):
            if (e.get("IdType") or e.get("EIdType")) == "doi" and e.text and e.text.strip():
                return e.text.strip()
    return None


def _autores(cita: ET.Element) -> str:
    autores = list(cita.iterfind("Article/AuthorList/Author"))
    if not autores:
        return ""
    primero = autores[0]
    nombre = _texto(primero.find("CollectiveName")) or " ".join(
        p for p in (_texto(primero.find("LastName")), _texto(primero.find("Initials"))) if p
    )
    return f"{nombre} et al." if len(autores) > 1 else nombre


def _resumen(cita: ET.Element) -> str:
    partes = []
    for seccion in cita.iterfind("Article/Abstract/AbstractText"):
        texto = _texto(seccion)
        etiqueta = seccion.get("Label")
        partes.append(f"{etiqueta}: {texto}" if etiqueta else texto)
    return "\n".join(p for p in partes if p)


def _leer_articulo(articulo: ET.Element) -> Articulo:
    cita = articulo.find("MedlineCitation")
    if cita is None:
        raise ErrorPubMed("PubmedArticle sin MedlineCitation")
    pmid = (cita.findtext("PMID") or "").strip()
    if not pmid.isdigit():
        raise ErrorPubMed(f"PMID no válido: {pmid!r}")
    titulo = _texto(cita.find("Article/ArticleTitle"))
    if titulo.strip("[].").lower() in {"", "not available"}:
        # Sin título en inglés: PubMed pone "[Not Available]" y el original va en VernacularTitle.
        titulo = _texto(cita.find("Article/VernacularTitle"))
    if not titulo:
        raise ErrorPubMed(f"El artículo {pmid} no tiene título")
    tipos = tuple(_texto(t) for t in cita.iterfind("Article/PublicationTypeList/PublicationType"))
    retraccion = any(c.get("RefType") == "RetractionIn" for c in cita.iterfind(".//CommentsCorrections"))
    return Articulo(
        pmid=pmid,
        titulo=titulo,
        autores=_autores(cita),
        revista=_texto(cita.find("Article/Journal/ISOAbbreviation"))
        or _texto(cita.find("Article/Journal/Title")),
        anio=_anio(cita),
        doi=_doi(articulo),
        tipos=tipos,
        idiomas=tuple(_texto(i) for i in cita.iterfind("Article/Language")),
        resumen=_resumen(cita),
        retractado=retraccion or TIPO_RETRACTADO in tipos,
    )


def leer_articulos(xml: bytes) -> list[Articulo]:
    """Artículos de una respuesta de efetch. Los libros (PubmedBookArticle) se ignoran."""
    try:
        raiz = ET.fromstring(xml)
    except ET.ParseError as e:
        raise ErrorPubMed(f"XML de PubMed no válido: {e}") from e
    if raiz.tag != "PubmedArticleSet":
        raise ErrorPubMed(f"Se esperaba PubmedArticleSet y llegó {raiz.tag}")
    return [_leer_articulo(a) for a in raiz.iterfind("PubmedArticle")]
