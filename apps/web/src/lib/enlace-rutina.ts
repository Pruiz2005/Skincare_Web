import type { Momento } from "@skincare/contrato";

/** Ids de los productos de cada momento, en orden de uso. */
export type ProductosPorMomento = Readonly<Record<Momento, readonly string[]>>;

const LARGO = 4;
const MAXIMO_POR_MOMENTO = 10;

/**
 * Código corto y estable de un producto (FNV-1a en base 36). Sale de su id, así que los
 * enlaces antiguos siguen valiendo aunque cambie el orden del catálogo. Un test
 * comprueba que no hay dos productos con el mismo código.
 */
export function codigoProducto(id: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return (h % 36 ** LARGO).toString(36).padStart(LARGO, "0");
}

/**
 * Parte final del enlace para compartir: «mañana-noche». Solo lleva productos, nunca el
 * perfil. Todo va en el enlace: la web no guarda las rutinas compartidas.
 */
export function codificarRutina(r: ProductosPorMomento): string {
  return `${r.manana.map(codigoProducto).join("")}-${r.noche.map(codigoProducto).join("")}`;
}

/** Productos de un enlace, o null si no es válido. Los que ya no están en el catálogo se omiten. */
export function descodificarRutina<P extends { id: string }>(
  texto: string,
  productos: readonly P[],
): Record<Momento, P[]> | null {
  const partes = /^([0-9a-z]*)-([0-9a-z]*)$/.exec(texto);
  if (!partes) return null;
  const porCodigo = new Map(productos.map((p) => [codigoProducto(p.id), p]));
  const leer = (s = ""): P[] | null => {
    if (s.length % LARGO !== 0 || s.length > LARGO * MAXIMO_POR_MOMENTO) return null;
    return (s.match(/.{4}/g) ?? []).flatMap((c) => porCodigo.get(c) ?? []);
  };
  const manana = leer(partes[1]);
  const noche = leer(partes[2]);
  if (!manana || !noche || manana.length + noche.length === 0) return null;
  return { manana, noche };
}
