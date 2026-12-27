"""Línea de comandos: `python -m evidencia <comando>`."""

from __future__ import annotations

import argparse
import datetime
import sys
from collections.abc import Sequence
from dataclasses import replace
from typing import get_args

from evidencia import almacen
from evidencia.articulo import leer_articulos
from evidencia.buscar import anadir, buscar, comprobar
from evidencia.clasificar import TipoEstudio
from evidencia.consultas import RAIZ_PIPELINE, ingredientes_de_la_app, leer_consultas
from evidencia.europepmc import ClienteEuropePMC
from evidencia.exportar import ARCHIVO_TS, generar_ts, ingredientes
from evidencia.pubmed import Cache, ClientePubMed, ErrorPubMed
from evidencia.revisar import Filtro, cola, leer_ingredientes, revisar

CARPETA_CACHE = RAIZ_PIPELINE / ".cache" / "pubmed"


def hoy() -> str:
    return datetime.date.today().isoformat()


def cliente() -> ClientePubMed:
    return ClientePubMed(cache=Cache(CARPETA_CACHE))


def cliente_europepmc() -> ClienteEuropePMC:
    return ClienteEuropePMC(cache=Cache(CARPETA_CACHE.with_name("europepmc")))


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
    print(f"Buscando en PubMed y Europe PMC ({len(consultas)} búsquedas)…")
    informe = buscar(cliente(), consultas, entradas, hoy(), cliente_europepmc())
    almacen.guardar(entradas)

    for consulta in consultas:
        nuevos = len(informe.nuevos.get(consulta.id, []))
        total = informe.encontrados[consulta.id]
        print(f"  {consulta.id:32} {total:5d} en {consulta.fuente}, {nuevos:3d} candidatos nuevos")
    print(f"\nCandidatos nuevos: {len(entradas) - antes}.")
    print(f"Ya estaban en la base (datos actualizados): {informe.actualizados}.")
    print(f"No propuestos (retractados, cartas, otros tipos): {len(informe.no_propuestos)}.")
    pendientes = sum(1 for e in entradas.values() if e.revision.estado == "pendiente")
    print(f"Pendientes de revisar: {pendientes}. Siguiente paso: python -m evidencia revisar")
    for pmid in informe.retractados_ya_revisados:
        print(f"¡ATENCIÓN! El artículo {pmid}, que ya estaba en la base, consta ahora como RETRACTADO.")
    return 0


def comando_anadir(args: argparse.Namespace) -> int:
    ids = {c.id for c in leer_consultas()}
    desconocidas = set(args.consulta) - ids
    if desconocidas:
        print(f"No existen estas búsquedas: {', '.join(sorted(desconocidas))}", file=sys.stderr)
        return 2
    if not all(p.isdigit() for p in args.pmid):
        print("Los PMID son números.", file=sys.stderr)
        return 2
    entradas = almacen.cargar()
    resultado = anadir(cliente(), args.pmid, args.consulta, entradas, hoy(), args.tipo)
    almacen.guardar(entradas)
    for pmid, texto in resultado.items():
        print(f"  {pmid}: {texto}")
    return 0 if all(not t.startswith(("no ", "no añadido")) for t in resultado.values()) else 1


def comando_comprobar(args: argparse.Namespace) -> int:
    entradas = almacen.cargar()
    print("Comprobando en PubMed los estudios aceptados (sin caché)…")
    informe = comprobar(cliente(), entradas, hoy())
    almacen.guardar(entradas)
    print(f"Comprobados: {informe.comprobados}.")
    for pmid in informe.desaparecidos:
        print(f"¡ATENCIÓN! PubMed ya no devuelve el artículo {pmid}: revísalo a mano.")
    for pmid in informe.retractados:
        e = entradas[pmid]
        print(f"¡ATENCIÓN! RETRACTADO: {pmid} · {e.autores} {e.anio} · {e.titulo}")
    if informe.retractados or informe.desaparecidos:
        print("\nEjecuta python -m evidencia exportar: los retractados saldrán de la app y los tests")
        print("señalarán las reglas que los citan, que habrá que revisar.")
        return 1
    print("Ningún estudio aceptado está retractado.")
    return 0


def comando_revisar(args: argparse.Namespace) -> int:
    consultas = leer_consultas()
    entradas = almacen.cargar()
    estados: frozenset[almacen.Estado] = frozenset(
        {"pendiente", "aplazado"} if args.aplazados else {"pendiente"}
    )
    if args.todos:
        estados = frozenset({"pendiente", "aplazado", "aceptado", "descartado"})
    filtro = Filtro(estados=estados, consulta=args.consulta, regla=args.regla, solo_alta=args.solo_alta)
    pendientes = cola(entradas.values(), consultas, filtro)
    if not pendientes:
        print("No hay nada que revisar con ese filtro.")
        return 0
    print(
        f"{len(pendientes)} artículos por revisar. Descargando los resúmenes (se guardan en la caché local)…"
    )
    resumenes = {
        a.pmid: a.resumen
        for xml in cliente().descargar([e.pmid for e in pendientes])
        for a in leer_articulos(xml)
    }
    resultado = revisar(
        pendientes,
        entradas,
        consultas,
        resumenes,
        hoy=hoy(),
        validos=ingredientes_de_la_app(),
        guardar=almacen.guardar,
    )
    aceptados = sum(1 for e in entradas.values() if e.en_la_app)
    print(f"\nRevisados en esta sesión: {resultado.revisados}. Aceptados en total: {aceptados}.")
    if resultado.revisados:
        print("Los cambios ya están guardados en datos/evidencia.json.")
    return 0


def comando_ingredientes(args: argparse.Namespace) -> int:
    entradas = almacen.cargar()
    if desconocidos := [p for p in args.pmid if p not in entradas]:
        print(f"No están en la base: {', '.join(desconocidos)}", file=sys.stderr)
        return 2
    correccion: almacen.CorreccionIngredientes | None = None
    if not args.automatico:
        nota = " ".join((args.nota or "").split())
        if not nota:
            print("Explica el motivo con --nota.", file=sys.stderr)
            return 2
        try:
            lista = leer_ingredientes(args.son, ingredientes_de_la_app())
        except ValueError as e:
            print(e, file=sys.stderr)
            return 2
        correccion = almacen.CorreccionIngredientes(lista, hoy(), nota)
    consultas = leer_consultas()
    for pmid in args.pmid:
        antes = ingredientes(entradas[pmid], consultas)
        entradas[pmid] = replace(entradas[pmid], correccion=correccion)
        despues = ingredientes(entradas[pmid], consultas)
        print(f"  {pmid}: {', '.join(antes) or 'ninguno'} → {', '.join(despues) or 'ninguno'}")
    almacen.guardar(entradas)
    print("Guardado. Siguiente paso: python -m evidencia exportar")
    return 0


def comando_exportar(args: argparse.Namespace) -> int:
    entradas = almacen.cargar()
    texto = generar_ts(entradas.values(), leer_consultas())
    aceptados = sum(1 for e in entradas.values() if e.en_la_app)
    ruta = ARCHIVO_TS.relative_to(RAIZ_PIPELINE.parent).as_posix()
    if args.comprobar:
        actual = ARCHIVO_TS.read_text(encoding="utf-8") if ARCHIVO_TS.exists() else ""
        if actual != texto:
            print(f"{ruta} no está al día: ejecuta python -m evidencia exportar", file=sys.stderr)
            return 1
        print(f"{ruta} está al día ({aceptados} estudios).")
        return 0
    ARCHIVO_TS.write_text(texto, encoding="utf-8", newline="\n")
    print(f"Escrito {ruta} con {aceptados} estudios aceptados.")
    return 0


def crear_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m evidencia",
        description="Busca estudios en PubMed y Europe PMC y los propone para la evidencia de la app.",
    )
    sub = parser.add_subparsers(dest="comando", required=True)
    p = sub.add_parser("buscar", help="Ejecuta las búsquedas de datos/consultas.toml y añade candidatos")
    p.add_argument("--consulta", action="append", metavar="ID", help="Solo esta búsqueda (se puede repetir)")
    p.set_defaults(funcion=comando_buscar)

    p = sub.add_parser("anadir", help="Añade artículos concretos por PMID (quedan pendientes de revisión)")
    p.add_argument("pmid", nargs="+", help="PMID del artículo")
    p.add_argument(
        "--consulta",
        action="append",
        required=True,
        metavar="ID",
        help="Búsqueda a la que se asocia (reglas)",
    )
    p.add_argument(
        "--tipo",
        choices=get_args(TipoEstudio),
        help="Tipo de estudio si PubMed no lo marca bien (explícalo en la nota al revisar)",
    )
    p.set_defaults(funcion=comando_anadir)

    p = sub.add_parser(
        "revisar", help="Revisa los candidatos uno a uno: aceptar, descartar o dejar para luego"
    )
    p.add_argument("--regla", metavar="RXX", help="Solo los que respaldan esta regla (p. ej. R09)")
    p.add_argument("--consulta", metavar="ID", help="Solo los de esta búsqueda")
    p.add_argument("--solo-alta", action="store_true", help="Solo nivel alto (guías, metaanálisis, ensayos…)")
    p.add_argument("--aplazados", action="store_true", help="Incluye también los dejados para luego")
    p.add_argument("--todos", action="store_true", help="Incluye también los ya aceptados o descartados")
    p.set_defaults(funcion=comando_revisar)

    p = sub.add_parser("ingredientes", help="Corrige los ingredientes que respalda un estudio")
    p.add_argument("pmid", nargs="+", help="PMID del artículo")
    grupo = p.add_mutually_exclusive_group(required=True)
    grupo.add_argument("--son", metavar="LISTA", help="Separados por comas (urea,glicerina) o «ninguno»")
    grupo.add_argument("--automatico", action="store_true", help="Quita la corrección: manda la búsqueda")
    p.add_argument("--nota", help="Motivo de la corrección (obligatorio con --son)")
    p.set_defaults(funcion=comando_ingredientes)

    p = sub.add_parser("comprobar", help="Comprueba en PubMed si algún estudio aceptado se ha retractado")
    p.set_defaults(funcion=comando_comprobar)

    p = sub.add_parser("exportar", help="Genera apps/api/src/datos/evidencia.ts con los estudios aceptados")
    p.add_argument("--comprobar", action="store_true", help="No escribe: falla si el archivo no está al día")
    p.set_defaults(funcion=comando_exportar)
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    # La consola de Windows no siempre usa UTF-8: sin esto, las tildes pueden romper la salida.
    for flujo in (sys.stdout, sys.stderr):
        if hasattr(flujo, "reconfigure"):
            flujo.reconfigure(encoding="utf-8")
    args = crear_parser().parse_args(argv)
    try:
        codigo: int = args.funcion(args)
    except (ErrorPubMed, almacen.ErrorAlmacen) as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("\nInterrumpido. Lo revisado hasta ahora ya estaba guardado.")
        return 130
    return codigo


if __name__ == "__main__":
    sys.exit(main())
