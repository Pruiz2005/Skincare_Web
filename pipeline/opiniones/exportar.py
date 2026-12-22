"""Archivos de salida: pipeline/datos/opiniones.json (en git) y src/data/opiniones.ts (para la app)."""

from __future__ import annotations

import json
from pathlib import Path

RAIZ_PIPELINE = Path(__file__).resolve().parent.parent
RAIZ_APP = RAIZ_PIPELINE.parent
CARPETA_SEPHORA = RAIZ_PIPELINE / "datos-externos" / "sephora"
ARCHIVO_CATALOGO = RAIZ_PIPELINE / "datos" / "opiniones-catalogo.json"
ARCHIVO_ELEGIDAS = RAIZ_PIPELINE / "datos" / "opiniones-elegidas.json"
ARCHIVO_JSON = RAIZ_PIPELINE / "datos" / "opiniones.json"
ARCHIVO_TS = RAIZ_APP / "src" / "data" / "opiniones.ts"

FUENTE: dict[str, str] = {
    "nombre": "Sephora Products and Skincare Reviews",
    "autoria": "Nady Inky (Kaggle)",
    "url": "https://www.kaggle.com/datasets/nadyinky/sephora-products-and-skincare-reviews",
    "licencia": "CC BY 4.0",
    "tienda": "Sephora (Estados Unidos)",
}

CABECERA = """\
// ARCHIVO GENERADO por `python -m opiniones exportar` (pipeline/). No editar a mano.
// Fragmentos cortos de reseñas reales de Sephora EE. UU., elegidos y traducidos a mano.
// No son evidencia científica: se muestran aparte y no cambian ninguna recomendación.
import type { Opiniones } from "@/lib/dominio/opiniones";

export const OPINIONES: Opiniones = """


class ErrorCatalogo(Exception):
    """El archivo de correspondencias con el catálogo no es válido."""


def leer_catalogo(ruta: Path = ARCHIVO_CATALOGO) -> dict[str, list[str]]:
    """Correspondencias revisadas a mano: id del producto de la app → ids de Sephora.
    Las claves que empiezan por "_" son notas."""
    datos: object = json.loads(ruta.read_text(encoding="utf-8"))
    if not isinstance(datos, dict):
        raise ErrorCatalogo(f"{ruta.name}: se esperaba un objeto")
    catalogo: dict[str, list[str]] = {}
    for clave, valor in datos.items():
        if not isinstance(clave, str) or clave.startswith("_"):
            continue
        if not isinstance(valor, list) or not valor or not all(
            isinstance(x, str) and x.startswith("P") for x in valor
        ):
            raise ErrorCatalogo(f"{ruta.name}: «{clave}» debe ser una lista de ids de Sephora (P…)")
        catalogo[clave] = [str(x) for x in valor]
    return catalogo


def a_json(opiniones: list[dict[str, object]]) -> dict[str, object]:
    return {"fuente": FUENTE, "opiniones": opiniones}


def texto_json(datos: dict[str, object]) -> str:
    return json.dumps(datos, ensure_ascii=False, indent=2) + "\n"


def generar_ts(datos: object) -> str:
    """La app recibe las opiniones agrupadas por producto y solo con lo que enseña."""
    if not isinstance(datos, dict) or not isinstance(datos.get("opiniones"), list):
        raise ErrorCatalogo(f"{ARCHIVO_JSON.name}: formato no válido")
    productos: dict[str, list[dict[str, object]]] = {}
    for o in datos["opiniones"]:
        productos.setdefault(o["producto"], []).append(
            {
                "texto": o["traduccion"],
                "sobre": None
                if o["ingrediente"] is None
                else {"nombre": o["sobre"], "ingrediente": o["ingrediente"]},
                "tipoPiel": o["tipoPiel"],
                "anio": int(o["fecha"][:4]),
            }
        )
    salida = {"fuente": datos["fuente"], "productos": productos}
    return CABECERA + json.dumps(salida, ensure_ascii=False, indent=2) + ";\n"
