"""Opiniones elegidas a mano: se validan y se comprueban contra las reseñas originales."""

from __future__ import annotations

import unicodedata
from collections.abc import Iterable, Mapping
from dataclasses import dataclass

from opiniones.ingredientes import ingredientes_de
from opiniones.sephora import ProductoSephora, Resena, TipoPielSephora

PIEL_APP: Mapping[TipoPielSephora, str] = {
    "dry": "seca",
    "normal": "normal",
    "combination": "mixta",
    "oily": "grasa",
}

# Solo fragmentos cortos: los textos son de quienes los escribieron.
MAX_PALABRAS = 25


class ErrorSeleccion(Exception):
    """Alguna opinión elegida no es válida o no coincide con las reseñas."""


@dataclass(frozen=True)
class Elegida:
    producto: str
    """Id del producto de la app en el que se muestra."""
    sephora: str
    ingrediente: str | None
    """None si la opinión es del propio producto; si no, el ingrediente que comparten."""
    original: str
    """Fragmento literal, en inglés."""
    traduccion: str


def leer_elegidas(datos: object) -> list[Elegida]:
    if not isinstance(datos, list):
        raise ErrorSeleccion("se esperaba una lista de opiniones")
    elegidas: list[Elegida] = []
    for n, x in enumerate(datos, 1):
        if not isinstance(x, dict):
            raise ErrorSeleccion(f"opinión {n}: se esperaba un objeto")
        textos: list[str] = []
        for campo in ("producto", "sephora", "original", "traduccion"):
            valor = x.get(campo)
            if not isinstance(valor, str) or not valor.strip():
                raise ErrorSeleccion(f"opinión {n}: falta «{campo}»")
            textos.append(valor)
        ingrediente = x.get("ingrediente")
        if ingrediente is not None and not isinstance(ingrediente, str):
            raise ErrorSeleccion(f"opinión {n}: «ingrediente» debe ser un texto o null")
        producto, sephora, original, traduccion = textos
        if len(original.split()) > MAX_PALABRAS:
            raise ErrorSeleccion(f"opinión {n} ({producto}): el fragmento pasa de {MAX_PALABRAS} palabras")
        elegidas.append(Elegida(producto, sephora, ingrediente, original, traduccion))
    return elegidas


def _sin_tildes(texto: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", texto) if not unicodedata.combining(c)).lower()


def nombre_completo(p: ProductoSephora) -> str:
    """Marca y nombre, sin repetir la marca si el nombre ya empieza por ella."""
    nombre = " ".join(p.nombre.split())
    if _sin_tildes(nombre).startswith(_sin_tildes(p.marca)):
        nombre = nombre[len(p.marca) :].strip()
    return f"{p.marca} {nombre}"


def preparar(
    elegidas: Iterable[Elegida],
    productos: Mapping[str, ProductoSephora],
    resenas: Iterable[Resena],
    catalogo: Mapping[str, list[str]],
) -> list[dict[str, object]]:
    """Comprueba cada opinión y le añade de qué producto habla, el tipo de piel, las estrellas y la fecha.

    `catalogo`: id de un producto de la app → ids de Sephora del mismo producto (revisado a mano).
    """
    elegidas = list(elegidas)
    ids = {e.sephora for e in elegidas}
    por_producto: dict[str, list[Resena]] = {}
    for r in resenas:
        if r.producto_id in ids:
            por_producto.setdefault(r.producto_id, []).append(r)

    errores: list[str] = []
    usadas: set[str] = set()
    salida: list[dict[str, object]] = []
    for e in elegidas:
        p = productos.get(e.sephora)
        if p is None:
            errores.append(f"{e.producto}: {e.sephora} no está en product_info.csv")
            continue
        if e.ingrediente is None and e.sephora not in catalogo.get(e.producto, []):
            errores.append(f"{e.producto}: {e.sephora} no es el mismo producto según opiniones-catalogo.json")
        if e.ingrediente is not None and e.ingrediente not in ingredientes_de(p):
            errores.append(f"{e.producto}: {e.sephora} no destaca «{e.ingrediente}»")
        halladas = {r.texto: r for r in por_producto.get(e.sephora, []) if e.original in r.texto}
        if len(halladas) != 1:
            errores.append(f"{e.producto}: el fragmento está en {len(halladas)} reseñas, no en una")
            continue
        r = next(iter(halladas.values()))
        if r.texto in usadas:
            errores.append(f"{e.producto}: esa reseña ya se usa en otra opinión")
        usadas.add(r.texto)
        salida.append(
            {
                "producto": e.producto,
                "ingrediente": e.ingrediente,
                "sobre": nombre_completo(p),
                "sephora": e.sephora,
                "original": e.original,
                "traduccion": e.traduccion,
                "estrellas": r.nota,
                "tipoPiel": PIEL_APP[r.tipo_piel] if r.tipo_piel else None,
                "fecha": r.fecha,
            }
        )
    if errores:
        raise ErrorSeleccion("\n".join(errores))
    return salida
