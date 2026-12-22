"""Cifras de opinión por ingrediente y por producto del catálogo.

Criterio (ver docs/decisiones.md): un producto de Sephora cuenta para un ingrediente
si Sephora lo destaca como ingrediente clave (columna `highlights`) o si aparece en su
nombre. No basta con que esté en algún punto de la lista INCI: muchos productos llevan
cantidades mínimas de ácido hialurónico o vitamina C que no explican la opinión.
"""

from __future__ import annotations

import re
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field

from opiniones.sephora import TIPOS_PIEL_SEPHORA, ProductoSephora, Resena, TipoPielSephora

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

# Solo cuidado facial: fuera labios, ojos, cuerpo, autobronceadores, suplementos, aparatos y estuches.
SUBCATEGORIAS_FUERA = frozenset(
    {"Lip Balms & Treatments", "Eye Care", "Self Tanners", "Wellness", "High Tech Tools", "Value & Gift Sets"}
)
_TIPO_FUERA = re.compile(r"body|eye|lip|teeth|hair", re.I)

PIEL_APP: Mapping[TipoPielSephora, str] = {
    "dry": "seca",
    "normal": "normal",
    "combination": "mixta",
    "oily": "grasa",
}

# Por debajo de estas cifras no se muestra nada: serían porcentajes poco fiables.
MIN_PRODUCTOS_INGREDIENTE = 3
MIN_RESENAS = 200
MIN_RESENAS_PRODUCTO = 50
MIN_RESENAS_PIEL = 50

_MINI = re.compile(r"^mini\s+", re.I)


def es_cuidado_facial(p: ProductoSephora) -> bool:
    return (
        p.categoria == "Skincare"
        and p.subcategoria not in SUBCATEGORIAS_FUERA
        and not _TIPO_FUERA.search(p.tipo)
    )


def ingredientes_de(p: ProductoSephora) -> set[str]:
    encontrados = {DESTACADOS[d] for d in p.destacados if d in DESTACADOS}
    encontrados |= {i for i, rx in EN_EL_NOMBRE.items() if rx.search(p.nombre)}
    return encontrados


def familia(p: ProductoSephora) -> tuple[str, str]:
    """Marca y nombre sin «Mini»: el tamaño normal y el «Mini» son el mismo producto."""
    return (p.marca.lower(), _MINI.sub("", p.nombre).lower())


# Dos productos con nombres distintos son el mismo si comparten al menos tantas reseñas
# y al menos esa fracción de las del más pequeño (una copia las comparte todas; una
# coincidencia casual, una o dos).
MIN_RESENAS_COMPARTIDAS = 5
FRACCION_COMPARTIDA = 0.5


class Familias:
    """Agrupa los ids de Sephora que son el mismo producto: los que comparten nombre (sin «Mini»)
    o casi todas sus reseñas. Lo segundo pilla los casos en que el nombre cambia («The Rice
    Wash…» y «Mini Rice Wash…») o hay estuches del mismo producto, porque Sephora les copia
    las reseñas."""

    def __init__(self) -> None:
        self._padre: dict[str, str] = {}
        self._por_nombre: dict[tuple[str, str], str] = {}
        self._productos_de_huella: dict[int, set[str]] = {}
        self._huellas_de: dict[str, set[int]] = {}
        self._cerrado = False

    def raiz(self, pid: str) -> str:
        self._padre.setdefault(pid, pid)
        while self._padre[pid] != pid:
            self._padre[pid] = self._padre[self._padre[pid]]
            pid = self._padre[pid]
        return pid

    def _unir(self, a: str, b: str) -> None:
        ra, rb = self.raiz(a), self.raiz(b)
        if ra != rb:
            self._padre[max(ra, rb)] = min(ra, rb)

    def anadir(self, p: ProductoSephora, r: Resena) -> None:
        self._unir(p.id, self._por_nombre.setdefault(familia(p), p.id))
        self._huellas_de.setdefault(p.id, set()).add(r.huella)
        if r.con_texto:
            self._productos_de_huella.setdefault(r.huella, set()).add(p.id)
        self._cerrado = False

    def _unir_copias(self) -> None:
        compartidas: dict[tuple[str, str], int] = {}
        for pids in self._productos_de_huella.values():
            if len(pids) > 1:
                orden = sorted(pids)
                for i, a in enumerate(orden):
                    for b in orden[i + 1 :]:
                        compartidas[(a, b)] = compartidas.get((a, b), 0) + 1
        for (a, b), n in compartidas.items():
            menor = min(len(self._huellas_de[a]), len(self._huellas_de[b]))
            if n >= MIN_RESENAS_COMPARTIDAS and n >= FRACCION_COMPARTIDA * menor:
                self._unir(a, b)
        self._cerrado = True

    def contar(self, ids: Iterable[str]) -> int:
        if not self._cerrado:
            self._unir_copias()
        return len({self.raiz(pid) for pid in ids})


@dataclass
class Recuento:
    resenas: int = 0
    suma_notas: int = 0
    contestan: int = 0
    recomiendan: int = 0
    por_piel: dict[TipoPielSephora, list[int]] = field(
        default_factory=lambda: {t: [0, 0] for t in TIPOS_PIEL_SEPHORA}
    )
    """Por tipo de piel: [contestan si lo recomiendan, lo recomiendan]."""
    vistas: set[int] = field(default_factory=set)

    def anadir(self, r: Resena) -> None:
        if r.huella in self.vistas:
            return
        self.vistas.add(r.huella)
        self.resenas += 1
        self.suma_notas += r.nota
        if r.recomienda is not None:
            self.contestan += 1
            self.recomiendan += r.recomienda
            if r.tipo_piel is not None:
                self.por_piel[r.tipo_piel][0] += 1
                self.por_piel[r.tipo_piel][1] += r.recomienda

    def cifras(self) -> dict[str, object]:
        por_piel = {
            PIEL_APP[t]: {"resenas": n, "recomiendan": round(100 * si / n)}
            for t, (n, si) in self.por_piel.items()
            if n >= MIN_RESENAS_PIEL
        }
        return {
            "resenas": self.resenas,
            "notaMedia": round(self.suma_notas / self.resenas, 1),
            "recomiendan": round(100 * self.recomiendan / self.contestan) if self.contestan else None,
            "porTipoPiel": por_piel,
        }


@dataclass
class Resumen:
    general: dict[str, object]
    """Todas las reseñas de cuidado facial: la referencia para comparar (en Sephora casi todo
    se recomienda, así que un porcentaje alto solo dice algo si supera a la media)."""
    ingredientes: dict[str, dict[str, object]]
    productos: dict[str, dict[str, object]]
    desde: str
    hasta: str
    resenas_leidas: int


def resumir(
    productos: Mapping[str, ProductoSephora],
    resenas: Iterable[Resena],
    catalogo: Mapping[str, list[str]],
) -> Resumen:
    """`catalogo`: id de un producto de la app → ids de Sephora del mismo producto (revisado a mano)."""
    faciales = {pid: p for pid, p in productos.items() if es_cuidado_facial(p)}
    ing_de = {pid: ingredientes_de(p) for pid, p in faciales.items()}
    app_de: dict[str, list[str]] = {}
    for app_id, ids in catalogo.items():
        for sid in ids:
            app_de.setdefault(sid, []).append(app_id)

    por_ing: dict[str, Recuento] = {}
    ids_por_ing: dict[str, set[str]] = {}
    por_prod: dict[str, Recuento] = {}
    general = Recuento()
    familias = Familias()
    ids_general: set[str] = set()
    fechas: list[str] = []
    leidas = 0
    for r in resenas:
        leidas += 1
        usada = False
        if r.producto_id in faciales:
            general.anadir(r)
            familias.anadir(faciales[r.producto_id], r)
            ids_general.add(r.producto_id)
            usada = True
        for ing in ing_de.get(r.producto_id, ()):
            por_ing.setdefault(ing, Recuento()).anadir(r)
            ids_por_ing.setdefault(ing, set()).add(r.producto_id)
            usada = True
        for app_id in app_de.get(r.producto_id, ()):
            por_prod.setdefault(app_id, Recuento()).anadir(r)
            usada = True
        if usada:
            fechas.append(r.fecha)

    ingredientes: dict[str, dict[str, object]] = {}
    for ing, rec in sorted(por_ing.items()):
        n_familias = familias.contar(ids_por_ing[ing])
        if n_familias >= MIN_PRODUCTOS_INGREDIENTE and rec.resenas >= MIN_RESENAS:
            ingredientes[ing] = {"productos": n_familias, **rec.cifras()}
    productos_app = {
        app_id: rec.cifras()
        for app_id, rec in sorted(por_prod.items())
        if rec.resenas >= MIN_RESENAS_PRODUCTO
    }
    return Resumen(
        general={"productos": familias.contar(ids_general), **general.cifras()},
        ingredientes=ingredientes,
        productos=productos_app,
        desde=min(fechas, default=""),
        hasta=max(fechas, default=""),
        resenas_leidas=leidas,
    )
