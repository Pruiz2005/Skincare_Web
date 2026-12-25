import type { SupabaseClient } from "@supabase/supabase-js";
import { INGREDIENTES } from "@/lib/dominio/ingredientes";
import { TIPOS_PIEL } from "@/lib/dominio/perfil";
import { CANALES_VENTA, type Producto } from "@/lib/dominio/producto";
import { CATEGORIAS_PASO } from "@/lib/dominio/rutina";

/**
 * Capa de datos del catálogo: lee las tablas `productos` y `precios` de
 * Supabase y convierte cada fila al tipo `Producto`. Lo que llega de la base
 * de datos se trata como desconocido y se valida campo a campo: una fila mal
 * formada se descarta (y se informa) en lugar de romper la rutina.
 */

/** Columnas que se piden a Supabase (con los precios de cada producto). */
export const COLUMNAS_PRODUCTO =
  "id, marca, nombre, categoria, descripcion, tipos_piel, ingredientes_clave, sin_fragancia, donde_comprar, " +
  "imagen_url, imagen_fuente_url, imagen_autoria, imagen_licencia, fuente_ingredientes_url, codigo_barras, " +
  "ingredientes_comprobados, precios (euros, tipo, fecha)";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function esUno<T extends string>(valores: readonly T[], x: unknown): x is T {
  return typeof x === "string" && (valores as readonly string[]).includes(x);
}

function listaDe<T extends string>(valores: readonly T[], x: unknown): T[] | null {
  if (!Array.isArray(x)) return null;
  const filtrada = x.filter((v): v is T => esUno(valores, v));
  return filtrada.length === x.length ? filtrada : null;
}

function textoNoVacio(x: unknown): x is string {
  return typeof x === "string" && x.trim() !== "";
}

function esFecha(x: unknown): x is string {
  return typeof x === "string" && FECHA.test(x);
}

/** PostgREST devuelve `numeric` como número, pero se acepta también como texto. */
function aNumero(x: unknown): number | null {
  const n = typeof x === "number" ? x : typeof x === "string" && x.trim() !== "" ? Number(x) : NaN;
  return Number.isFinite(n) ? n : null;
}

/**
 * Elige el precio más reciente de una lista de filas de `precios`. Si hay dos
 * del mismo día, gana el comprobado. Devuelve null si no hay ninguno válido.
 */
export function precioMasReciente(filas: unknown): Producto["precio"] | null {
  if (!Array.isArray(filas)) return null;
  let mejor: Producto["precio"] | null = null;
  for (const f of filas as unknown[]) {
    if (typeof f !== "object" || f === null) continue;
    const d = f as Record<string, unknown>;
    const euros = aNumero(d.euros);
    if (euros === null || euros <= 0 || !esFecha(d.fecha) || !esUno(["estimado", "comprobado"] as const, d.tipo)) continue;
    const precio: Producto["precio"] = { euros, tipo: d.tipo, fecha: d.fecha };
    if (
      !mejor ||
      precio.fecha > mejor.fecha ||
      (precio.fecha === mejor.fecha && precio.tipo === "comprobado" && mejor.tipo === "estimado")
    ) {
      mejor = precio;
    }
  }
  return mejor;
}

export type ResultadoFila = { ok: true; producto: Producto } | { ok: false; id: string; motivo: string };

/** Valida una fila de `productos` (con sus `precios`) y la convierte en `Producto`. */
export function productoDesdeFila(fila: unknown): ResultadoFila {
  if (typeof fila !== "object" || fila === null) return { ok: false, id: "?", motivo: "no es un objeto" };
  const d = fila as Record<string, unknown>;
  const id = typeof d.id === "string" ? d.id : "?";
  const mal = (motivo: string): ResultadoFila => ({ ok: false, id, motivo });

  if (!textoNoVacio(d.id)) return mal("id vacío");
  if (!textoNoVacio(d.marca) || !textoNoVacio(d.nombre)) return mal("falta la marca o el nombre");
  if (!esUno(CATEGORIAS_PASO, d.categoria)) return mal(`categoría desconocida: ${String(d.categoria)}`);
  if (typeof d.descripcion !== "string") return mal("falta la descripción");
  const tiposPiel = listaDe(TIPOS_PIEL, d.tipos_piel);
  if (!tiposPiel || tiposPiel.length === 0) return mal("tipos de piel no válidos");
  const ingredientesClave = listaDe(INGREDIENTES, d.ingredientes_clave);
  if (!ingredientesClave) return mal("ingrediente clave desconocido");
  if (typeof d.sin_fragancia !== "boolean") return mal("sin_fragancia no es sí/no");
  const dondeComprar = listaDe(CANALES_VENTA, d.donde_comprar);
  if (!dondeComprar || dondeComprar.length === 0) return mal("dónde comprar no válido");
  if (!textoNoVacio(d.fuente_ingredientes_url) || !esFecha(d.ingredientes_comprobados)) {
    return mal("falta la fuente de los ingredientes");
  }
  if (d.codigo_barras !== null && d.codigo_barras !== undefined && !textoNoVacio(d.codigo_barras)) {
    return mal("código de barras no válido");
  }

  let imagen: Producto["imagen"] = null;
  if (d.imagen_url !== null && d.imagen_url !== undefined) {
    if (
      !textoNoVacio(d.imagen_url) ||
      !textoNoVacio(d.imagen_fuente_url) ||
      !textoNoVacio(d.imagen_autoria) ||
      !textoNoVacio(d.imagen_licencia)
    ) {
      return mal("imagen incompleta");
    }
    imagen = { url: d.imagen_url, fuenteUrl: d.imagen_fuente_url, autoria: d.imagen_autoria, licencia: d.imagen_licencia };
  }

  const precio = precioMasReciente(d.precios);
  if (!precio) return mal("sin precio");

  return {
    ok: true,
    producto: {
      id: d.id,
      marca: d.marca,
      nombre: d.nombre,
      categoria: d.categoria,
      descripcion: d.descripcion,
      tiposPiel,
      ingredientesClave,
      sinFragancia: d.sin_fragancia,
      precio,
      dondeComprar,
      imagen,
      fuenteIngredientes: {
        url: d.fuente_ingredientes_url,
        codigoBarras: d.codigo_barras ?? null,
        comprobado: d.ingredientes_comprobados,
      },
    },
  };
}

export interface Catalogo {
  productos: Producto[];
  /** Filas que no se han podido usar, con el motivo. */
  descartados: { id: string; motivo: string }[];
}

/** Convierte todas las filas; las no válidas van a `descartados`. */
export function catalogoDesdeFilas(filas: readonly unknown[]): Catalogo {
  const catalogo: Catalogo = { productos: [], descartados: [] };
  for (const fila of filas) {
    const r = productoDesdeFila(fila);
    if (r.ok) catalogo.productos.push(r.producto);
    else catalogo.descartados.push({ id: r.id, motivo: r.motivo });
  }
  catalogo.productos.sort((a, b) => a.id.localeCompare(b.id));
  return catalogo;
}

/** Lee el catálogo completo de Supabase. Lanza un error si la consulta falla. */
export async function leerCatalogo(cliente: SupabaseClient): Promise<Catalogo> {
  const { data, error } = await cliente.from("productos").select(COLUMNAS_PRODUCTO);
  if (error) throw new Error(`No se pudo leer el catálogo de Supabase: ${error.message}`);
  return catalogoDesdeFilas((data ?? []) as unknown[]);
}
