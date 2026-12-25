import type { Ingrediente } from "./ingredientes.ts";
import type { TipoPiel } from "./perfil.ts";
import type { CategoriaPaso } from "./rutina.ts";

export const CANALES_VENTA = ["farmacia", "supermercado", "perfumeria", "online"] as const;
export type CanalVenta = (typeof CANALES_VENTA)[number];

export interface ImagenProducto {
  url: string;
  /** Página de la que sale la imagen, para citarla. */
  fuenteUrl: string;
  autoria: string;
  licencia: string;
}

export interface Producto {
  id: string;
  marca: string;
  /** Nombre con el que se vende en España. */
  nombre: string;
  categoria: CategoriaPaso;
  /** Frase corta y sencilla de para qué sirve. */
  descripcion: string;
  tiposPiel: readonly TipoPiel[];
  ingredientesClave: readonly Ingrediente[];
  sinFragancia: boolean;
  precio: {
    euros: number;
    /** "estimado" mientras no se haya comprobado en una tienda española. */
    tipo: "estimado" | "comprobado";
    fecha: string;
  };
  dondeComprar: readonly CanalVenta[];
  imagen: ImagenProducto | null;
  /** Fuente donde se comprobó la lista de ingredientes (INCI). */
  fuenteIngredientes: {
    /** Ficha de Open Beauty Facts o página oficial de la marca. */
    url: string;
    /** Opcional: las webs de las marcas no siempre lo muestran. */
    codigoBarras: string | null;
    comprobado: string;
  };
}
