"""Lectura y validación de los CSV del conjunto «Sephora Products and Skincare Reviews» (Kaggle).

Los CSV vienen de fuera: se comprueban las columnas y cada fila se valida antes de usarse.
Las filas con datos que no se entienden se descartan y se cuentan.
"""

from __future__ import annotations

import ast
import csv
import re
import sys
from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

# Algunas reseñas son muy largas.
csv.field_size_limit(min(sys.maxsize, 2**31 - 1))

TipoPielSephora = Literal["dry", "normal", "combination", "oily"]
TIPOS_PIEL_SEPHORA: tuple[TipoPielSephora, ...] = ("dry", "normal", "combination", "oily")

COLUMNAS_PRODUCTOS = (
    "product_id",
    "product_name",
    "brand_name",
    "ingredients",
    "highlights",
    "primary_category",
    "secondary_category",
    "tertiary_category",
)
COLUMNAS_RESENAS = ("product_id", "rating", "is_recommended", "skin_type", "submission_time", "review_text")
# Todo lo que describe una reseña (sin el producto). El conjunto no trae un id de reseña: dos filas
# con todos estos campos iguales son la misma reseña copiada en otro producto (p. ej. el «Mini»).
CAMPOS_HUELLA = (
    "rating",
    "is_recommended",
    "helpfulness",
    "total_feedback_count",
    "total_neg_feedback_count",
    "total_pos_feedback_count",
    "submission_time",
    "review_text",
    "review_title",
    "skin_tone",
    "eye_color",
    "skin_type",
    "hair_color",
)

_FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}")


class ErrorDatos(Exception):
    """Los CSV no tienen el formato esperado."""


@dataclass(frozen=True)
class ProductoSephora:
    id: str
    nombre: str
    marca: str
    ingredientes: str
    destacados: tuple[str, ...]
    categoria: str
    subcategoria: str
    tipo: str


@dataclass(frozen=True)
class Resena:
    producto_id: str
    nota: int
    """De 1 a 5 estrellas."""
    recomienda: bool | None
    """None si la persona no contestó."""
    tipo_piel: TipoPielSephora | None
    fecha: str
    """AAAA-MM-DD."""
    huella: int
    """Identifica la reseña para no contarla dos veces: Sephora repite las mismas
    reseñas en el tamaño normal y en el «Mini» de un producto."""
    con_texto: bool
    """Sin texto, dos reseñas distintas pueden coincidir en todo: no se toman por copias."""


@dataclass
class Descartes:
    productos: int = 0
    resenas: int = 0


def _abrir(ruta: Path, columnas: tuple[str, ...]) -> Iterator[dict[str, str]]:
    with ruta.open(encoding="utf-8", newline="") as f:
        lector = csv.DictReader(f)
        faltan = [c for c in columnas if c not in (lector.fieldnames or [])]
        if faltan:
            raise ErrorDatos(f"{ruta.name}: faltan columnas {', '.join(faltan)}")
        for fila in lector:
            yield {k: (v or "") for k, v in fila.items() if k is not None}


def _destacados(texto: str) -> tuple[str, ...] | None:
    """La columna `highlights` es una lista de Python escrita como texto: "['Vegan', 'SPF']"."""
    if not texto.strip():
        return ()
    try:
        valor: object = ast.literal_eval(texto)
    except (ValueError, SyntaxError):
        return None
    if not isinstance(valor, list) or not all(isinstance(x, str) for x in valor):
        return None
    return tuple(str(x) for x in valor)


def leer_productos(ruta: Path, descartes: Descartes) -> dict[str, ProductoSephora]:
    productos: dict[str, ProductoSephora] = {}
    for fila in _abrir(ruta, COLUMNAS_PRODUCTOS):
        destacados = _destacados(fila["highlights"])
        if not fila["product_id"] or destacados is None:
            descartes.productos += 1
            continue
        productos[fila["product_id"]] = ProductoSephora(
            id=fila["product_id"],
            nombre=fila["product_name"].strip(),
            marca=fila["brand_name"].strip(),
            ingredientes=fila["ingredients"],
            destacados=destacados,
            categoria=fila["primary_category"],
            subcategoria=fila["secondary_category"],
            tipo=fila["tertiary_category"],
        )
    return productos


def _nota(texto: str) -> int | None:
    try:
        n = float(texto)
    except ValueError:
        return None
    return int(n) if n.is_integer() and 1 <= n <= 5 else None


def _recomienda(texto: str) -> bool | Literal["error"] | None:
    if texto == "":
        return None
    if texto in ("1", "1.0"):
        return True
    if texto in ("0", "0.0"):
        return False
    return "error"


def _tipo_piel(texto: str) -> TipoPielSephora | None:
    for t in TIPOS_PIEL_SEPHORA:
        if texto == t:
            return t
    return None


def leer_resenas(rutas: list[Path], descartes: Descartes) -> Iterator[Resena]:
    for ruta in rutas:
        for fila in _abrir(ruta, COLUMNAS_RESENAS):
            nota = _nota(fila["rating"])
            recomienda = _recomienda(fila["is_recommended"])
            if not fila["product_id"] or nota is None or recomienda == "error" or not _FECHA.match(
                fila["submission_time"]
            ):
                descartes.resenas += 1
                continue
            texto = fila["review_text"].strip()
            campos = tuple(fila.get(c, "") for c in CAMPOS_HUELLA)
            yield Resena(
                producto_id=fila["product_id"],
                nota=nota,
                recomienda=recomienda,
                tipo_piel=_tipo_piel(fila["skin_type"]),
                fecha=fila["submission_time"][:10],
                huella=hash(campos if texto else (*campos, fila["product_id"])),
                con_texto=bool(texto),
            )
