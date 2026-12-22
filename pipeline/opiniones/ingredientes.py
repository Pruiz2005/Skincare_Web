"""Qué ingrediente de la app destaca un producto de Sephora.

Criterio (ver docs/decisiones.md): cuenta si Sephora lo destaca como ingrediente clave
(columna `highlights`) o si aparece en su nombre. No basta con que esté en algún punto de
la lista INCI: muchos productos llevan cantidades mínimas que no explican la opinión.
"""

from __future__ import annotations

import re
from collections.abc import Mapping

from opiniones.sephora import ProductoSephora

# Etiquetas de `highlights` que nombran un ingrediente, con su ingrediente de la app.
DESTACADOS: Mapping[str, str] = {
    "Hyaluronic Acid": "acido-hialuronico",
    "Vitamin C": "vitamina-c",
    "Niacinamide": "niacinamida",
    "Salicylic Acid": "acido-salicilico",
    "Retinol": "retinoide",
    "AHA/Glycolic Acid": "aha",
    "Lactic Acid": "aha",
    "SPF": "filtros-solares",
    "UV Protection": "filtros-solares",
    "Reef Safe SPF": "filtros-solares",
}

# Ingredientes que se reconocen en el nombre del producto (en inglés).
EN_EL_NOMBRE: Mapping[str, re.Pattern[str]] = {
    "ceramidas": re.compile(r"ceramide", re.I),
    "acido-hialuronico": re.compile(r"hyaluron", re.I),
    "urea": re.compile(r"\burea\b", re.I),
    "escualano": re.compile(r"squalane", re.I),
    "pantenol": re.compile(r"panthenol", re.I),
    "centella": re.compile(r"centella|\bcica\b", re.I),
    "niacinamida": re.compile(r"niacinamide", re.I),
    "acido-salicilico": re.compile(r"salicylic|\bBHA\b", re.I),
    "acido-azelaico": re.compile(r"azelaic", re.I),
    "retinoide": re.compile(r"retinol|retinoid|retinal\b", re.I),
    "vitamina-c": re.compile(r"vitamin c\b", re.I),
    "aha": re.compile(r"\bAHA\b|glycolic|lactic acid|mandelic", re.I),
    "filtros-solares": re.compile(r"\bSPF\b|sunscreen", re.I),
}


def ingredientes_de(p: ProductoSephora) -> set[str]:
    encontrados = {DESTACADOS[d] for d in p.destacados if d in DESTACADOS}
    encontrados |= {i for i, rx in EN_EL_NOMBRE.items() if rx.search(p.nombre)}
    return encontrados
