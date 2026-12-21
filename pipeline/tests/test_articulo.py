from pathlib import Path

import pytest

from evidencia.articulo import Articulo, leer_articulos
from evidencia.pubmed import ErrorPubMed

# Respuesta real de efetch (diciembre de 2026) con los resúmenes recortados.
MUESTRA = (Path(__file__).parent / "datos" / "efetch_muestra.xml").read_bytes()


def por_pmid() -> dict[str, Articulo]:
    return {a.pmid: a for a in leer_articulos(MUESTRA)}


def test_lee_los_cinco_articulos_reales() -> None:
    assert sorted(por_pmid()) == ["27874885", "39624444", "40707570", "41847993", "42901881"]


def test_lee_los_datos_de_un_ensayo() -> None:
    a = por_pmid()["27874885"]
    assert "azelaic" in a.titulo.lower()
    assert a.anio == 2016
    assert a.autores.endswith(" et al.")
    assert a.doi is None  # en PubMed no consta: el DOI es opcional
    assert "Randomized Controlled Trial" in a.tipos
    assert a.idiomas == ("eng",)
    assert a.revista
    assert not a.retractado


def test_detecta_el_articulo_retractado() -> None:
    a = por_pmid()["39624444"]
    assert a.retractado
    assert "Retracted Publication" in a.tipos


def test_lee_los_tipos_de_guia_y_metaanalisis() -> None:
    articulos = por_pmid()
    assert "Practice Guideline" in articulos["41847993"].tipos
    assert articulos["41847993"].doi == "10.1111/jdv.70331"
    assert "Network Meta-Analysis" in articulos["40707570"].tipos


def xml(cita: str, extra: str = "") -> bytes:
    return f"""<?xml version="1.0"?>
<PubmedArticleSet>
  <PubmedArticle>
    <MedlineCitation><PMID>123</PMID>{cita}</MedlineCitation>
    {extra}
  </PubmedArticle>
  <PubmedBookArticle><BookDocument><PMID>999</PMID></BookDocument></PubmedBookArticle>
</PubmedArticleSet>""".encode()


ARTICULO_SIMPLE = """<Article>
  <Journal>
    <Title>Revista larga</Title>
    <JournalIssue><PubDate><MedlineDate>2019 Nov-Dec</MedlineDate></PubDate></JournalIssue>
  </Journal>
  <ArticleTitle>Efecto del <i>retinol</i>
     tópico</ArticleTitle>
  <Abstract>
    <AbstractText Label="OBJETIVO">Medir.</AbstractText>
    <AbstractText Label="RESULTADOS">Mejora.</AbstractText>
  </Abstract>
  <AuthorList><Author><CollectiveName>Grupo de Acné</CollectiveName></Author></AuthorList>
  <ELocationID EIdType="doi">10.1/abc</ELocationID>
  <PublicationTypeList><PublicationType UI="D016428">Journal Article</PublicationType></PublicationTypeList>
</Article>"""


def test_casos_que_no_estan_en_la_muestra() -> None:
    [a] = leer_articulos(xml(ARTICULO_SIMPLE))  # el libro se ignora
    assert a.titulo == "Efecto del retinol tópico"
    assert a.autores == "Grupo de Acné"  # autor colectivo y único: sin "et al."
    assert a.anio == 2019  # sacado de MedlineDate
    assert a.revista == "Revista larga"  # sin abreviatura ISO
    assert a.doi == "10.1/abc"  # desde ELocationID
    assert a.resumen == "OBJETIVO: Medir.\nRESULTADOS: Mejora."
    assert a.tipos == ("Journal Article",)


def test_sin_titulo_en_ingles_usa_el_original() -> None:
    sin_ingles = ARTICULO_SIMPLE.replace(
        "</ArticleTitle>", "</ArticleTitle><VernacularTitle>Prise en charge de l'acné.</VernacularTitle>"
    ).replace("Efecto del <i>retinol</i>\n     tópico", "[Not Available].")
    [a] = leer_articulos(xml(sin_ingles))
    assert a.titulo == "Prise en charge de l'acné."


@pytest.mark.parametrize(
    "contenido",
    [
        b"esto no es xml",
        b"<eSearchResult/>",
        xml("<Article><ArticleTitle></ArticleTitle></Article>"),
        xml(ARTICULO_SIMPLE).replace(b"<PMID>123</PMID>", b"<PMID>abc</PMID>"),
    ],
)
def test_rechaza_respuestas_invalidas(contenido: bytes) -> None:
    with pytest.raises(ErrorPubMed):
        leer_articulos(contenido)
