"""Búsquedas definidas en datos/consultas.toml, validadas contra el código de la app."""

from __future__ import annotations

import re
import tomllib
from dataclasses import dataclass
from pathlib import Path
from typing import Literal, get_args

from evidencia.clasificar import TIPOS_PUBMED, TipoEstudio

RAIZ_PIPELINE = Path(__file__).resolve().parents[1]
RAIZ_APP = RAIZ_PIPELINE.parent
ARCHIVO_CONSULTAS = RAIZ_PIPELINE / "datos" / "consultas.toml"

# Filtro que se añade a todas las búsquedas.
FILTRO_HUMANOS = "NOT (animals[mh] NOT humans[mh])"
MAXIMO_POR_DEFECTO = 25
TODOS_LOS_TIPOS: tuple[TipoEstudio, ...] = get_args(TipoEstudio)


def filtro_tipos(tipos: tuple[TipoEstudio, ...]) -> str:
    """Filtro [pt] de PubMed sacado de la misma tabla que usa el clasificador."""
    nombres = sorted(nombre for tipo, grupo in TIPOS_PUBMED if tipo in tipos for nombre in grupo)
    return "(" + " OR ".join(f'"{n}"[pt]' for n in nombres) + ")"


def filtro_europepmc(tipos: tuple[TipoEstudio, ...]) -> str:
    """El mismo filtro con la sintaxis de Europe PMC, limitado a lo que está en PubMed (SRC:MED)."""
    nombres = sorted(nombre for tipo, grupo in TIPOS_PUBMED if tipo in tipos for nombre in grupo)
    return "(" + " OR ".join(f'PUB_TYPE:"{n}"' for n in nombres) + ") AND SRC:MED"


Fuente = Literal["pubmed", "europepmc"]
FUENTES: tuple[Fuente, ...] = get_args(Fuente)

ID_VALIDO = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


class ErrorConsultas(Exception):
    """consultas.toml tiene un error."""


@dataclass(frozen=True)
class Consulta:
    id: str
    descripcion: str
    reglas: tuple[str, ...]
    ingredientes: tuple[str, ...]
    termino: str
    tipos: tuple[TipoEstudio, ...] = TODOS_LOS_TIPOS
    maximo: int = MAXIMO_POR_DEFECTO
    fuente: Fuente = "pubmed"
    """Dónde se busca. Los datos de cada artículo salen siempre de PubMed."""

    @property
    def termino_completo(self) -> str:
        if self.fuente == "europepmc":
            return f"({self.termino}) AND {filtro_europepmc(self.tipos)}"
        return f"({self.termino}) AND {filtro_tipos(self.tipos)} {FILTRO_HUMANOS}"


def reglas_de_la_app(raiz: Path = RAIZ_APP) -> set[str]:
    texto = (raiz / "packages/motor/src" / "reglas.ts").read_text(encoding="utf-8")
    return set(re.findall(r'\bid: "(R\d+)"', texto))


def ingredientes_de_la_app(raiz: Path = RAIZ_APP) -> set[str]:
    texto = (raiz / "packages/contrato/src" / "ingredientes.ts").read_text(encoding="utf-8")
    lista = texto.split("export const INGREDIENTES = [", 1)[1].split("]", 1)[0]
    return set(re.findall(r'"([a-z-]+)"', lista))


def _lista_de_textos(valor: object, campo: str, id_: str) -> tuple[str, ...]:
    if not isinstance(valor, list) or not all(isinstance(v, str) for v in valor):
        raise ErrorConsultas(f"{id_}: «{campo}» debe ser una lista de textos")
    return tuple(str(v) for v in valor)


def _texto(datos: dict[str, object], campo: str, id_: str) -> str:
    valor = datos.get(campo)
    if not isinstance(valor, str) or not valor.strip():
        raise ErrorConsultas(f"{id_}: falta «{campo}»")
    return valor.strip()


def _tipos(valor: object, id_: str) -> tuple[TipoEstudio, ...]:
    textos = _lista_de_textos(valor, "tipos", id_)
    validos = [t for t in TODOS_LOS_TIPOS if t in textos]
    if not textos or len(validos) != len(set(textos)):
        raise ErrorConsultas(f"{id_}: «tipos» debe elegir entre {list(TODOS_LOS_TIPOS)}")
    return tuple(validos)


def _fuente(valor: object, id_: str) -> Fuente:
    for fuente in FUENTES:
        if valor == fuente:
            return fuente
    raise ErrorConsultas(f"{id_}: «fuente» debe ser una de {list(FUENTES)}")


def _maximo(valor: object, id_: str) -> int:
    if not isinstance(valor, int) or isinstance(valor, bool) or not 1 <= valor <= 200:
        raise ErrorConsultas(f"{id_}: «maximo» debe ser un número entre 1 y 200")
    return valor


def leer_consultas(
    contenido: str | None = None,
    *,
    reglas: set[str] | None = None,
    ingredientes: set[str] | None = None,
) -> list[Consulta]:
    """Lee y valida las búsquedas. Las reglas e ingredientes deben existir en la app."""
    if contenido is None:
        contenido = ARCHIVO_CONSULTAS.read_text(encoding="utf-8")
    reglas = reglas_de_la_app() if reglas is None else reglas
    ingredientes = ingredientes_de_la_app() if ingredientes is None else ingredientes
    try:
        datos = tomllib.loads(contenido)
    except tomllib.TOMLDecodeError as e:
        raise ErrorConsultas(f"consultas.toml no es TOML válido: {e}") from e
    lista = datos.get("consulta")
    if not isinstance(lista, list) or not lista:
        raise ErrorConsultas("No hay ninguna [[consulta]]")

    consultas: list[Consulta] = []
    for i, bruto in enumerate(lista, start=1):
        if not isinstance(bruto, dict):
            raise ErrorConsultas(f"La consulta {i} no es una tabla")
        id_ = _texto(bruto, "id", f"consulta {i}")
        if not ID_VALIDO.match(id_):
            raise ErrorConsultas(f"{id_}: el id solo puede tener minúsculas, números y guiones")
        if id_ in {c.id for c in consultas}:
            raise ErrorConsultas(f"{id_}: id repetido")
        sobrantes = set(bruto) - {
            "id",
            "descripcion",
            "reglas",
            "ingredientes",
            "termino",
            "tipos",
            "maximo",
            "fuente",
        }
        if sobrantes:
            raise ErrorConsultas(f"{id_}: campos desconocidos {sorted(sobrantes)}")
        consulta = Consulta(
            id=id_,
            descripcion=_texto(bruto, "descripcion", id_),
            reglas=_lista_de_textos(bruto.get("reglas"), "reglas", id_),
            ingredientes=_lista_de_textos(bruto.get("ingredientes", []), "ingredientes", id_),
            termino=_texto(bruto, "termino", id_),
            tipos=_tipos(bruto.get("tipos", list(TODOS_LOS_TIPOS)), id_),
            maximo=_maximo(bruto.get("maximo", MAXIMO_POR_DEFECTO), id_),
            fuente=_fuente(bruto.get("fuente", "pubmed"), id_),
        )
        if not consulta.reglas:
            raise ErrorConsultas(f"{id_}: debe respaldar al menos una regla")
        if desconocidas := set(consulta.reglas) - reglas:
            raise ErrorConsultas(f"{id_}: reglas que no existen en la app {sorted(desconocidas)}")
        if desconocidos := set(consulta.ingredientes) - ingredientes:
            raise ErrorConsultas(f"{id_}: ingredientes que no existen en la app {sorted(desconocidos)}")
        consultas.append(consulta)
    return consultas
