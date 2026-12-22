"""Línea de comandos: `python -m opiniones <comando>`."""

from __future__ import annotations

import argparse
import datetime
import json
import sys
from collections.abc import Sequence

from opiniones.exportar import (
    ARCHIVO_JSON,
    ARCHIVO_TS,
    CARPETA_SEPHORA,
    ErrorCatalogo,
    a_json,
    generar_ts,
    leer_catalogo,
    texto_json,
)
from opiniones.resumen import resumir
from opiniones.sephora import Descartes, ErrorDatos, leer_productos, leer_resenas


def comando_resumir(_args: argparse.Namespace) -> int:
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
        desconocidos = sorted({s for ids in catalogo.values() for s in ids} - productos.keys())
        if desconocidos:
            faltan = ", ".join(desconocidos)
            print(f"Ids de Sephora que no están en product_info.csv: {faltan}", file=sys.stderr)
            return 2
        resumen = resumir(productos, leer_resenas(rutas_resenas, descartes), catalogo)
    except (ErrorDatos, ErrorCatalogo) as e:
        print(e, file=sys.stderr)
        return 2
    ARCHIVO_JSON.write_text(
        texto_json(a_json(resumen, datetime.date.today().isoformat())), encoding="utf-8", newline="\n"
    )
    print(f"Reseñas leídas: {resumen.resenas_leidas} (descartadas por no válidas: {descartes.resenas}).")
    print(f"Productos descartados por datos no válidos: {descartes.productos}.")
    g = resumen.general
    print(f"  Media de cuidado facial: {g['resenas']} reseñas, {g['recomiendan']} % lo recomiendan.")
    for ing, cifras in resumen.ingredientes.items():
        n, total, pct = cifras["productos"], cifras["resenas"], cifras["recomiendan"]
        print(f"  {ing}: {n} productos, {total} reseñas, {pct} %")
    for app_id, cifras in resumen.productos.items():
        print(f"  [catálogo] {app_id}: {cifras['resenas']} reseñas, {cifras['recomiendan']} %")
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
    sub.add_parser("resumir", help="Lee los CSV de Sephora y guarda las cifras en datos/opiniones.json.")
    p_exp = sub.add_parser("exportar", help="Genera src/data/opiniones.ts a partir de datos/opiniones.json.")
    p_exp.add_argument("--comprobar", action="store_true", help="Solo comprueba que está al día.")
    args = parser.parse_args(argv)
    if args.comando == "resumir":
        return comando_resumir(args)
    return comando_exportar(args)


if __name__ == "__main__":
    sys.exit(main())
