import type { Producto } from "@skincare/contrato";

const OPEN_BEAUTY_FACTS = "https://world.openbeautyfacts.org/";

/** Página oficial del producto, si es de donde salieron sus ingredientes. Null si la fuente es Open Beauty Facts. */
export function webOficial(producto: Producto): string | null {
  const { url } = producto.fuenteIngredientes;
  return url.startsWith(OPEN_BEAUTY_FACTS) ? null : url;
}

/** Búsqueda neutral de dónde comprarlo: sin tienda preferida ni enlaces de afiliado. */
export function buscarTiendas(producto: Producto): string {
  const consulta = new URLSearchParams({ q: `${producto.marca} ${producto.nombre} comprar España` });
  return `https://www.google.com/search?${consulta}`;
}
