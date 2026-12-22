"""Archivos de salida: pipeline/datos/opiniones.json (en git) y src/data/opiniones.ts (para la app)."""

from __future__ import annotations

import json
from pathlib import Path

from opiniones.resumen import Resumen

RAIZ_PIPELINE = Path(__file__).resolve().parent.parent
RAIZ_APP = RAIZ_PIPELINE.parent
CARPETA_SEPHORA = RAIZ_PIPELINE / "datos-externos" / "sephora"
ARCHIVO_CATALOGO = RAIZ_PIPELINE / "datos" / "opiniones-catalogo.json"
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
// Cifras de opinión de clientes de Sephora EE. UU. (sin textos de las reseñas).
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


def a_json(resumen: Resumen, generado: str) -> dict[str, object]:
    return {
        "fuente": {**FUENTE, "desde": resumen.desde[:7], "hasta": resumen.hasta[:7]},
        "generado": generado,
        "general": resumen.general,
        "ingredientes": resumen.ingredientes,
        "productos": resumen.productos,
    }


def texto_json(datos: dict[str, object]) -> str:
    return json.dumps(datos, ensure_ascii=False, indent=2) + "\n"


def generar_ts(datos: object) -> str:
    return CABECERA + json.dumps(datos, ensure_ascii=False, indent=2) + ";\n"
