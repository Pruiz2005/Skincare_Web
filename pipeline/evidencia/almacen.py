"""Base de evidencia en datos/evidencia.json: candidatos, revisiones y notas.

Solo guarda metadatos (título, revista, año, DOI, tipos). Los resúmenes pueden
tener copyright y se quedan en la caché local, fuera de git.
"""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field, replace
from pathlib import Path
from typing import Literal, get_args

from evidencia.articulo import Articulo
from evidencia.clasificar import NIVEL_POR_TIPO, Nivel, TipoEstudio, clasificar
from evidencia.consultas import RAIZ_PIPELINE, ingredientes_de_la_app

ARCHIVO_EVIDENCIA = RAIZ_PIPELINE / "datos" / "evidencia.json"
VERSION = 1

Estado = Literal["pendiente", "aceptado", "descartado", "aplazado"]
FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class ErrorAlmacen(Exception):
    """evidencia.json tiene un error."""


@dataclass(frozen=True)
class Revision:
    estado: Estado = "pendiente"
    fecha: str | None = None
    nota: str = ""


@dataclass(frozen=True)
class CorreccionIngredientes:
    """Ingredientes que respalda de verdad el estudio, decididos al leerlo.

    Sustituyen a los de sus búsquedas. Vacío = no respalda ninguno.
    """

    ingredientes: tuple[str, ...]
    fecha: str
    nota: str


@dataclass(frozen=True)
class Limite:
    """Resultado en contra o con matices que la app enseña junto a los estudios a favor."""

    ingredientes: tuple[str, ...]
    texto: str
    """Frase para la app, en lenguaje claro."""
    fecha: str


@dataclass(frozen=True)
class Entrada:
    pmid: str
    titulo: str
    autores: str
    revista: str
    anio: int | None
    doi: str | None
    tipos: tuple[str, ...]
    idiomas: tuple[str, ...]
    retractado: bool
    tipo_estudio: TipoEstudio | None
    nivel: Nivel | None
    consultas: tuple[str, ...]
    encontrado: str
    """Fecha en que apareció por primera vez."""
    comprobado: str
    """Última fecha en que se leyeron sus datos de PubMed (incluido si está retractado)."""
    revision: Revision = field(default_factory=Revision)
    tipo_manual: TipoEstudio | None = None
    """Tipo asignado a mano cuando PubMed no marca bien el artículo (se explica en la nota)."""
    correccion: CorreccionIngredientes | None = None
    """Si existe, manda sobre los ingredientes de las búsquedas."""
    limite: Limite | None = None
    """Lo que el estudio no demuestra o tiene en contra. No cuenta como respaldo."""

    @property
    def en_la_app(self) -> bool:
        """Solo llega a la app lo aceptado, con nivel y no retractado."""
        return self.revision.estado == "aceptado" and self.nivel is not None and not self.retractado


def entrada_desde_articulo(
    articulo: Articulo, consultas: tuple[str, ...], hoy: str, tipo_manual: TipoEstudio | None = None
) -> Entrada:
    c = clasificar(articulo)
    tipo, nivel = c.tipo, c.nivel
    if tipo_manual is not None and not articulo.retractado:
        tipo, nivel = tipo_manual, NIVEL_POR_TIPO[tipo_manual]
    return Entrada(
        pmid=articulo.pmid,
        titulo=articulo.titulo,
        autores=articulo.autores,
        revista=articulo.revista,
        anio=articulo.anio,
        doi=articulo.doi,
        tipos=articulo.tipos,
        idiomas=articulo.idiomas,
        retractado=articulo.retractado,
        tipo_estudio=tipo,
        nivel=nivel,
        consultas=tuple(sorted(set(consultas))),
        encontrado=hoy,
        comprobado=hoy,
        tipo_manual=tipo_manual,
    )


def actualizar(anterior: Entrada, articulo: Articulo, consultas: tuple[str, ...], hoy: str) -> Entrada:
    """Datos frescos de PubMed, conservando la revisión y la fecha en que se encontró."""
    nueva = entrada_desde_articulo(articulo, anterior.consultas + consultas, hoy, anterior.tipo_manual)
    return replace(
        nueva,
        encontrado=anterior.encontrado,
        revision=anterior.revision,
        correccion=anterior.correccion,
        limite=anterior.limite,
    )


# --- Lectura y escritura -------------------------------------------------


def _a_json(entrada: Entrada) -> dict[str, object]:
    datos = asdict(entrada)
    datos["tipos"] = list(entrada.tipos)
    datos["idiomas"] = list(entrada.idiomas)
    datos["consultas"] = list(entrada.consultas)
    if entrada.correccion is None:
        del datos["correccion"]  # solo se guarda en los estudios corregidos
    if entrada.limite is None:
        del datos["limite"]
    return datos


def guardar(entradas: dict[str, Entrada], archivo: Path = ARCHIVO_EVIDENCIA) -> None:
    contenido = {
        "version": VERSION,
        "articulos": {pmid: _a_json(entradas[pmid]) for pmid in sorted(entradas, key=int)},
    }
    archivo.parent.mkdir(parents=True, exist_ok=True)
    texto = json.dumps(contenido, ensure_ascii=False, indent=2) + "\n"
    archivo.write_text(texto, encoding="utf-8", newline="\n")


def _campo[T](datos: dict[str, object], nombre: str, tipo: type[T], pmid: str) -> T:
    valor = datos.get(nombre)
    if not isinstance(valor, tipo) or (tipo is int and isinstance(valor, bool)):
        raise ErrorAlmacen(f"{pmid}: «{nombre}» no válido")
    return valor


def _opcional[T](datos: dict[str, object], nombre: str, tipo: type[T], pmid: str) -> T | None:
    return None if datos.get(nombre) is None else _campo(datos, nombre, tipo, pmid)


def _textos(datos: dict[str, object], nombre: str, pmid: str) -> tuple[str, ...]:
    valor = _campo(datos, nombre, list, pmid)
    if not all(isinstance(v, str) for v in valor):
        raise ErrorAlmacen(f"{pmid}: «{nombre}» debe ser una lista de textos")
    return tuple(str(v) for v in valor)


def _fecha(datos: dict[str, object], nombre: str, pmid: str) -> str:
    valor = _campo(datos, nombre, str, pmid)
    if not FECHA.match(valor):
        raise ErrorAlmacen(f"{pmid}: «{nombre}» debe ser una fecha AAAA-MM-DD")
    return valor


def _literal[T](valor: object, opciones: tuple[T, ...], nombre: str, pmid: str) -> T:
    for opcion in opciones:
        if valor == opcion:
            return opcion
    raise ErrorAlmacen(f"{pmid}: «{nombre}» debe ser uno de {list(opciones)}")


def _correccion(datos: dict[str, object], pmid: str, ingredientes: set[str]) -> CorreccionIngredientes | None:
    bruto = _opcional(datos, "correccion", dict, pmid)
    if bruto is None:
        return None
    lista = _textos(bruto, "ingredientes", pmid)
    if desconocidos := set(lista) - ingredientes:
        raise ErrorAlmacen(f"{pmid}: ingredientes que no existen en la app {sorted(desconocidos)}")
    return CorreccionIngredientes(
        ingredientes=lista,
        fecha=_fecha(bruto, "fecha", pmid),
        nota=_campo(bruto, "nota", str, pmid),
    )


def _limite(datos: dict[str, object], pmid: str, ingredientes: set[str]) -> Limite | None:
    bruto = _opcional(datos, "limite", dict, pmid)
    if bruto is None:
        return None
    lista = _textos(bruto, "ingredientes", pmid)
    if not lista or set(lista) - ingredientes:
        raise ErrorAlmacen(f"{pmid}: el límite debe nombrar ingredientes de la app, no {list(lista)}")
    texto = _campo(bruto, "texto", str, pmid)
    if not texto.strip():
        raise ErrorAlmacen(f"{pmid}: el límite no tiene texto")
    return Limite(ingredientes=lista, texto=texto, fecha=_fecha(bruto, "fecha", pmid))


def _entrada(pmid: str, datos: object, ingredientes: set[str]) -> Entrada:
    if not pmid.isdigit() or not isinstance(datos, dict):
        raise ErrorAlmacen(f"Entrada no válida: {pmid!r}")
    if datos.get("pmid") != pmid:
        raise ErrorAlmacen(f"{pmid}: el pmid no coincide con la clave")
    revision = _campo(datos, "revision", dict, pmid)
    tipo = datos.get("tipo_estudio")
    nivel = datos.get("nivel")
    tipo_manual = datos.get("tipo_manual")
    return Entrada(
        pmid=pmid,
        titulo=_campo(datos, "titulo", str, pmid),
        autores=_campo(datos, "autores", str, pmid),
        revista=_campo(datos, "revista", str, pmid),
        anio=_opcional(datos, "anio", int, pmid),
        doi=_opcional(datos, "doi", str, pmid),
        tipos=_textos(datos, "tipos", pmid),
        idiomas=_textos(datos, "idiomas", pmid),
        retractado=_campo(datos, "retractado", bool, pmid),
        tipo_estudio=None if tipo is None else _literal(tipo, get_args(TipoEstudio), "tipo_estudio", pmid),
        nivel=None if nivel is None else _literal(nivel, get_args(Nivel), "nivel", pmid),
        consultas=_textos(datos, "consultas", pmid),
        encontrado=_fecha(datos, "encontrado", pmid),
        comprobado=_fecha(datos, "comprobado", pmid),
        revision=Revision(
            estado=_literal(revision.get("estado"), get_args(Estado), "revision.estado", pmid),
            fecha=None if revision.get("fecha") is None else _fecha(revision, "fecha", pmid),
            nota=_campo(revision, "nota", str, pmid),
        ),
        tipo_manual=None
        if tipo_manual is None
        else _literal(tipo_manual, get_args(TipoEstudio), "tipo_manual", pmid),
        correccion=_correccion(datos, pmid, ingredientes),
        limite=_limite(datos, pmid, ingredientes),
    )


def cargar(archivo: Path = ARCHIVO_EVIDENCIA) -> dict[str, Entrada]:
    """Entradas por PMID. Si el archivo no existe, la base está vacía."""
    if not archivo.exists():
        return {}
    try:
        datos: object = json.loads(archivo.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise ErrorAlmacen(f"evidencia.json no es JSON válido: {e}") from e
    if not isinstance(datos, dict) or datos.get("version") != VERSION:
        raise ErrorAlmacen(f"evidencia.json: se esperaba la versión {VERSION}")
    articulos = datos.get("articulos")
    if not isinstance(articulos, dict):
        raise ErrorAlmacen("evidencia.json: falta «articulos»")
    ingredientes = ingredientes_de_la_app()
    return {str(pmid): _entrada(str(pmid), valor, ingredientes) for pmid, valor in articulos.items()}
