import json
from dataclasses import replace
from pathlib import Path

import pytest

from evidencia import almacen
from evidencia.almacen import CorreccionIngredientes, ErrorAlmacen, Revision
from evidencia.buscar import anadir, buscar, comprobar
from evidencia.consultas import Consulta
from evidencia.pubmed import Cache, ClientePubMed

MUESTRA = (Path(__file__).parent / "datos" / "efetch_muestra.xml").read_bytes()


class PubMedFalso:
    """Transporte falso: esearch devuelve PMIDs fijos por término; efetch, la muestra real."""

    def __init__(self, por_termino: dict[str, list[str]], xml: bytes = MUESTRA) -> None:
        self.por_termino = por_termino
        self.xml = xml

    def __call__(self, url: str) -> bytes:
        if "esearch" in url:
            pmids = next((p for t, p in self.por_termino.items() if t in url), [])
            return json.dumps({"esearchresult": {"count": str(len(pmids) * 10), "idlist": pmids}}).encode()
        return self.xml


def consulta(id_: str, termino: str) -> Consulta:
    return Consulta(id=id_, descripcion=id_, reglas=("R01",), ingredientes=(), termino=termino)


def sin_esperas(transporte: PubMedFalso) -> ClientePubMed:
    return ClientePubMed(transporte, dormir=lambda _: None)


TODOS = ["27874885", "39624444", "40707570", "41847993", "42901881"]


def test_anade_solo_los_candidatos_que_se_proponen() -> None:
    entradas: dict[str, almacen.Entrada] = {}
    pubmed = PubMedFalso({"azelaico": TODOS[:3], "guias": TODOS[2:]})
    informe = buscar(
        sin_esperas(pubmed), [consulta("a", "azelaico"), consulta("b", "guias")], entradas, "2026-12-21"
    )
    assert sorted(entradas) == ["27874885", "40707570", "41847993", "42901881"]
    assert informe.no_propuestos == {"39624444": "Artículo retractado"}
    assert entradas["40707570"].consultas == ("a", "b")  # salió en las dos búsquedas
    assert entradas["40707570"].nivel == "alta"
    assert entradas["42901881"].nivel == "moderada"
    assert all(e.revision.estado == "pendiente" for e in entradas.values())
    assert informe.encontrados == {"a": 30, "b": 30}


def test_volver_a_buscar_conserva_las_revisiones() -> None:
    entradas: dict[str, almacen.Entrada] = {}
    pubmed = PubMedFalso({"x": TODOS})
    buscar(sin_esperas(pubmed), [consulta("a", "x")], entradas, "2026-12-01")
    revisada = Revision("aceptado", "2026-12-02", "Ensayo de referencia")
    correccion = CorreccionIngredientes(("acido-azelaico",), "2026-12-02", "Solo estudia este")
    entradas["27874885"] = replace(entradas["27874885"], revision=revisada, correccion=correccion)

    informe = buscar(sin_esperas(pubmed), [consulta("b", "x")], entradas, "2026-12-21")
    e = entradas["27874885"]
    assert e.revision == revisada
    assert e.correccion == correccion
    assert e.encontrado == "2026-12-01"
    assert e.comprobado == "2026-12-21"
    assert e.consultas == ("a", "b")
    assert informe.actualizados == 4
    assert not informe.nuevos


def test_avisa_si_un_articulo_de_la_base_pasa_a_estar_retractado() -> None:
    entradas: dict[str, almacen.Entrada] = {}
    xml_sin_retractar = MUESTRA.replace(b"Retracted Publication", b"Review").replace(
        b"RetractionIn", b"CommentIn"
    )
    buscar(
        sin_esperas(PubMedFalso({"x": TODOS}, xml_sin_retractar)),
        [consulta("a", "x")],
        entradas,
        "2026-12-01",
    )
    antes = entradas["39624444"]
    assert not antes.retractado

    informe = buscar(sin_esperas(PubMedFalso({"x": TODOS})), [consulta("a", "x")], entradas, "2026-12-21")
    despues = entradas["39624444"]
    assert informe.retractados_ya_revisados == ["39624444"]
    assert despues.retractado
    assert not despues.en_la_app


def test_guardar_y_cargar_es_estable(tmp_path: Path) -> None:
    archivo = tmp_path / "evidencia.json"
    entradas: dict[str, almacen.Entrada] = {}
    buscar(sin_esperas(PubMedFalso({"x": TODOS})), [consulta("a", "x")], entradas, "2026-12-21")
    entradas["41847993"] = replace(
        entradas["41847993"],
        revision=Revision("aceptado", "2026-12-21", "Guía EDF"),
        correccion=CorreccionIngredientes((), "2026-12-22", "No evalúa ninguno"),
    )
    almacen.guardar(entradas, archivo)
    texto = archivo.read_text(encoding="utf-8")
    assert almacen.cargar(archivo) == entradas
    almacen.guardar(almacen.cargar(archivo), archivo)
    assert archivo.read_text(encoding="utf-8") == texto  # mismo orden, mismo texto
    assert list(json.loads(texto)["articulos"]) == sorted(entradas, key=int)
    assert texto.count('"correccion"') == 1  # solo en el estudio corregido
    assert "resumen" not in texto  # los resúmenes no se guardan


def test_si_no_hay_archivo_la_base_esta_vacia(tmp_path: Path) -> None:
    assert almacen.cargar(tmp_path / "no-existe.json") == {}


@pytest.mark.parametrize(
    ("ruta", "valor", "mensaje"),
    [
        (["version"], 2, "versión"),
        (["articulos", "41847993", "nivel"], "altísima", "nivel"),
        (["articulos", "41847993", "revision", "estado"], "quizá", "estado"),
        (["articulos", "41847993", "anio"], "2026", "anio"),
        (["articulos", "41847993", "comprobado"], "ayer", "fecha"),
        (["articulos", "41847993", "pmid"], "1", "no coincide"),
        (
            ["articulos", "41847993", "correccion"],
            {"ingredientes": ["oro"], "fecha": "2026-12-22", "nota": ""},
            "ingredientes que no existen",
        ),
        (["articulos", "41847993", "correccion"], {"ingredientes": []}, "fecha"),
    ],
)
def test_rechaza_archivos_mal_formados(tmp_path: Path, ruta: list[str], valor: object, mensaje: str) -> None:
    archivo = tmp_path / "evidencia.json"
    entradas: dict[str, almacen.Entrada] = {}
    buscar(sin_esperas(PubMedFalso({"x": TODOS})), [consulta("a", "x")], entradas, "2026-12-21")
    almacen.guardar(entradas, archivo)
    datos = json.loads(archivo.read_text(encoding="utf-8"))
    nodo = datos
    for clave in ruta[:-1]:
        nodo = nodo[clave]
    nodo[ruta[-1]] = valor
    archivo.write_text(json.dumps(datos), encoding="utf-8")
    with pytest.raises(ErrorAlmacen, match=mensaje):
        almacen.cargar(archivo)


def test_anadir_por_pmid_y_tipo_manual_que_sobrevive_a_buscar() -> None:
    entradas: dict[str, almacen.Entrada] = {}
    # Muestra sin tipos útiles para el 42901881: simulamos un "Journal Article" a secas.
    xml = MUESTRA.replace(b">Scoping Review<", b">Journal Article<")
    pubmed = PubMedFalso({"x": TODOS}, xml)
    r = anadir(sin_esperas(pubmed), ["42901881", "1"], ["a"], entradas, "2026-12-21")
    assert r["42901881"].startswith("no añadido")
    assert r["1"] == "no existe en PubMed"
    assert not entradas

    r = anadir(sin_esperas(pubmed), ["42901881"], ["a"], entradas, "2026-12-21", tipo_manual="revision")
    assert r["42901881"] == "añadido, pendiente de revisión"
    e = entradas["42901881"]
    assert (e.tipo_estudio, e.nivel, e.tipo_manual) == ("revision", "moderada", "revision")
    assert e.revision.estado == "pendiente"

    buscar(sin_esperas(pubmed), [consulta("b", "x")], entradas, "2026-12-22")
    assert entradas["42901881"].tipo_estudio == "revision"  # la búsqueda no borra el tipo manual
    assert entradas["42901881"].consultas == ("a", "b")


def test_el_tipo_manual_no_salva_a_un_retractado() -> None:
    entradas: dict[str, almacen.Entrada] = {}
    pubmed = PubMedFalso({"x": TODOS})
    r = anadir(sin_esperas(pubmed), ["39624444"], ["a"], entradas, "2026-12-21", tipo_manual="guia")
    assert r["39624444"].startswith("no añadido")


def test_comprobar_detecta_retractados_entre_los_aceptados_sin_usar_la_cache(tmp_path: Path) -> None:
    entradas: dict[str, almacen.Entrada] = {}
    xml_sin_retractar = MUESTRA.replace(b"Retracted Publication", b"Review").replace(
        b"RetractionIn", b"CommentIn"
    )
    antes = PubMedFalso({"x": TODOS}, xml_sin_retractar)
    cache = Cache(tmp_path)
    buscar(ClientePubMed(antes, cache, dormir=lambda _: None), [consulta("a", "x")], entradas, "2026-12-01")
    for pmid in ("39624444", "41847993"):
        entradas[pmid] = replace(entradas[pmid], revision=Revision("aceptado", "2026-12-01"))

    # Deja en la caché la misma petición que hará comprobar, con la versión sin retractar.
    list(ClientePubMed(antes, cache, dormir=lambda _: None).descargar(["39624444", "41847993"]))
    ahora = ClientePubMed(PubMedFalso({}, MUESTRA), cache, dormir=lambda _: None)
    informe = comprobar(ahora, entradas, "2026-12-21")
    assert informe.comprobados == 2
    assert informe.retractados == ["39624444"]
    assert entradas["39624444"].retractado
    assert entradas["39624444"].revision.estado == "aceptado"  # la decisión no se toca…
    assert not entradas["39624444"].en_la_app  # …pero ya no llega a la app
    assert entradas["41847993"].comprobado == "2026-12-21"


def test_el_limite_se_guarda_se_carga_y_se_valida(tmp_path: Path) -> None:
    ruta = tmp_path / "evidencia.json"
    limite = almacen.Limite(("zinc",), "Las pruebas son flojas.", "2026-12-27")
    [primera, *_] = almacen.cargar().values()
    entrada = replace(primera, limite=limite)
    almacen.guardar({entrada.pmid: entrada}, ruta)
    assert almacen.cargar(ruta)[entrada.pmid].limite == limite
    almacen.guardar({entrada.pmid: replace(entrada, limite=replace(limite, ingredientes=("oro",)))}, ruta)
    with pytest.raises(almacen.ErrorAlmacen, match="límite"):
        almacen.cargar(ruta)
