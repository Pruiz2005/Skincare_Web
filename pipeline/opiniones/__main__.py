"""Línea de comandos: `python -m opiniones <comando>`."""

from __future__ import annotations

import argparse
import json
import sys
from collections.abc import Sequence

from opiniones.exportar import (
    ARCHIVO_ELEGIDAS,
    ARCHIVO_JSON,
    ARCHIVO_TS,
    CARPETA_SEPHORA,
    ErrorCatalogo,
    a_json,
    generar_ts,
    leer_catalogo,
    texto_json,
)
from opiniones.seleccion import ErrorSeleccion, leer_elegidas, preparar
from opiniones.sephora import Descartes, ErrorDatos, leer_productos, leer_resenas


def comando_preparar(_args: argparse.Namespace) -> int:
    ruta_productos = CARPETA_SEPHORA / "product_info.csv"
    rutas_resenas = sorted(CARPETA_SEPHORA.glob("reviews_*.csv"))
    if not ruta_productos.exists() or not rutas_resenas:
        print(
            f"Faltan los CSV de Kaggle en {CARPETA_SEPHORA} (product_info.csv y reviews_*.csv).",
            file=sys.stderr,
        )
        return 2
    try:
        catalogo = leer_catalogo()
        descartes = Descartes()
        productos = leer_productos(ruta_productos, descartes)
        elegidas = leer_elegidas(json.loads(ARCHIVO_ELEGIDAS.read_text(encoding="utf-8")))
        opiniones = preparar(elegidas, productos, leer_resenas(rutas_resenas, descartes), catalogo)
    except (ErrorDatos, ErrorCatalogo, ErrorSeleccion) as e:
        print(e, file=sys.stderr)
        return 2
    ARCHIVO_JSON.write_text(texto_json(a_json(opiniones)), encoding="utf-8", newline="\n")
    print(f"{len(opiniones)} opiniones comprobadas, para {len({e.producto for e in elegidas})} productos.")
    print(f"Guardado en {ARCHIVO_JSON}. Ahora: python -m opiniones exportar")
    return 0


def comando_exportar(args: argparse.Namespace) -> int:
    datos: object = json.loads(ARCHIVO_JSON.read_text(encoding="utf-8"))
    nuevo = generar_ts(datos)
    if args.comprobar:
        actual = ARCHIVO_TS.read_text(encoding="utf-8") if ARCHIVO_TS.exists() else ""
        if actual != nuevo:
            print(f"{ARCHIVO_TS} no está al día: ejecuta `python -m opiniones exportar`.", file=sys.stderr)
            return 1
        print("Al día.")
        return 0
    ARCHIVO_TS.write_text(nuevo, encoding="utf-8", newline="\n")
    print(f"Generado {ARCHIVO_TS}.")
    return 0


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m opiniones", description=__doc__)
    sub = parser.add_subparsers(dest="comando", required=True)
    sub.add_parser("preparar", help="Comprueba las opiniones elegidas y genera datos/opiniones.json.")
    p_exp = sub.add_parser("exportar", help="Genera src/data/opiniones.ts a partir de datos/opiniones.json.")
    p_exp.add_argument("--comprobar", action="store_true", help="Solo comprueba que está al día.")
    args = parser.parse_args(argv)
    if args.comando == "preparar":
        return comando_preparar(args)
    return comando_exportar(args)


if __name__ == "__main__":
    sys.exit(main())
