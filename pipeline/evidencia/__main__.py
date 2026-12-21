"""Línea de comandos: `python -m evidencia <comando>`."""

from __future__ import annotations

import argparse
import datetime
import sys
from collections.abc import Sequence

from evidencia import almacen
from evidencia.buscar import buscar
from evidencia.consultas import RAIZ_PIPELINE, leer_consultas
from evidencia.pubmed import Cache, ClientePubMed, ErrorPubMed

CARPETA_CACHE = RAIZ_PIPELINE / ".cache" / "pubmed"


def hoy() -> str:
    return datetime.date.today().isoformat()


def cliente() -> ClientePubMed:
    return ClientePubMed(cache=Cache(CARPETA_CACHE))


def comando_buscar(args: argparse.Namespace) -> int:
    consultas = leer_consultas()
    if args.consulta:
        desconocidas = set(args.consulta) - {c.id for c in consultas}
        if desconocidas:
            print(f"No existen estas búsquedas: {', '.join(sorted(desconocidas))}", file=sys.stderr)
            return 2
        consultas = [c for c in consultas if c.id in args.consulta]
    entradas = almacen.cargar()
    antes = len(entradas)
    print(f"Buscando en PubMed ({len(consultas)} búsquedas)…")
    informe = buscar(cliente(), consultas, entradas, hoy())
    almacen.guardar(entradas)

    for consulta in consultas:
        nuevos = len(informe.nuevos.get(consulta.id, []))
        total = informe.encontrados[consulta.id]
        print(f"  {consulta.id:32} {total:5d} en PubMed, {nuevos:3d} candidatos nuevos")
    print(f"\nCandidatos nuevos: {len(entradas) - antes}.")
    print(f"Ya estaban en la base (datos actualizados): {informe.actualizados}.")
    print(f"No propuestos (retractados, cartas, otros tipos): {len(informe.no_propuestos)}.")
    pendientes = sum(1 for e in entradas.values() if e.revision.estado == "pendiente")
    print(f"Pendientes de revisar: {pendientes}. Siguiente paso: python -m evidencia revisar")
    for pmid in informe.retractados_ya_revisados:
        print(f"¡ATENCIÓN! El artículo {pmid}, que ya estaba en la base, consta ahora como RETRACTADO.")
    return 0


def crear_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m evidencia",
        description="Busca estudios en PubMed y los propone para la base de evidencia de la app.",
    )
    sub = parser.add_subparsers(dest="comando", required=True)
    p = sub.add_parser("buscar", help="Ejecuta las búsquedas de datos/consultas.toml y añade candidatos")
    p.add_argument("--consulta", action="append", metavar="ID", help="Solo esta búsqueda (se puede repetir)")
    p.set_defaults(funcion=comando_buscar)
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    args = crear_parser().parse_args(argv)
    try:
        codigo: int = args.funcion(args)
    except (ErrorPubMed, almacen.ErrorAlmacen) as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1
    return codigo


if __name__ == "__main__":
    sys.exit(main())
