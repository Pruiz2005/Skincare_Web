"""Nivel de evidencia de un artículo según los tipos de publicación de PubMed.

Se usa la misma escala que las reglas de la app (`NivelEvidencia` en
packages/contrato/src/evidencia.ts): guías, metaanálisis, revisiones sistemáticas y
ensayos aleatorizados → "alta"; revisiones narrativas → "moderada". El nivel
"consenso" es solo para reglas sin estudios y aquí no se usa.

Es una primera criba automática: un ensayo pequeño o mal hecho también sale
como "alta". Por eso todo pasa por la revisión humana antes de llegar a la app.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from evidencia.articulo import Articulo

TipoEstudio = Literal["guia", "metaanalisis", "revision-sistematica", "ensayo-aleatorizado", "revision"]
Nivel = Literal["alta", "moderada"]

# De más fuerte a más débil: si un artículo tiene varios tipos, gana el primero.
TIPOS_PUBMED: tuple[tuple[TipoEstudio, frozenset[str]], ...] = (
    (
        "guia",
        frozenset(
            {
                "Practice Guideline",
                "Guideline",
                "Consensus Statement",
                "Consensus Development Conference",
                "Consensus Development Conference, NIH",
            }
        ),
    ),
    ("metaanalisis", frozenset({"Meta-Analysis", "Network Meta-Analysis"})),
    ("revision-sistematica", frozenset({"Systematic Review"})),
    ("ensayo-aleatorizado", frozenset({"Randomized Controlled Trial"})),
    ("revision", frozenset({"Review", "Scoping Review"})),
)

NIVEL_POR_TIPO: dict[TipoEstudio, Nivel] = {
    "guia": "alta",
    "metaanalisis": "alta",
    "revision-sistematica": "alta",
    "ensayo-aleatorizado": "alta",
    "revision": "moderada",
}

NOMBRE_TIPO: dict[TipoEstudio, str] = {
    "guia": "Guía clínica",
    "metaanalisis": "Metaanálisis",
    "revision-sistematica": "Revisión sistemática",
    "ensayo-aleatorizado": "Ensayo clínico aleatorizado",
    "revision": "Revisión",
}

# Publicaciones que no aportan resultados propios aunque traigan otro tipo.
TIPOS_SIN_RESULTADOS = frozenset(
    {
        "Retraction of Publication",
        "Expression of Concern",
        "Published Erratum",
        "Comment",
        "Letter",
        "Editorial",
    }
)


@dataclass(frozen=True)
class Clasificacion:
    tipo: TipoEstudio | None
    nivel: Nivel | None
    motivo: str

    @property
    def se_propone(self) -> bool:
        return self.nivel is not None


def clasificar(articulo: Articulo) -> Clasificacion:
    if articulo.retractado:
        return Clasificacion(None, None, "Artículo retractado")
    tipos = set(articulo.tipos)
    sin_resultados = tipos & TIPOS_SIN_RESULTADOS
    if sin_resultados:
        return Clasificacion(
            None, None, f"No aporta resultados propios ({', '.join(sorted(sin_resultados))})"
        )
    for tipo, nombres_pubmed in TIPOS_PUBMED:
        if tipos & nombres_pubmed:
            return Clasificacion(tipo, NIVEL_POR_TIPO[tipo], NOMBRE_TIPO[tipo])
    return Clasificacion(
        None, None, "Tipo de estudio no incluido (" + (", ".join(articulo.tipos) or "sin tipo") + ")"
    )
