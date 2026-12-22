import type { Ingrediente } from "./ingredientes";
import type { TipoPiel } from "./perfil";

/**
 * Opiniones de clientes (reseñas de Sephora EE. UU.) resumidas en cifras.
 * No son evidencia científica: se muestran aparte de los estudios y no
 * intervienen en el motor de reglas. Se generan en pipeline/ (`python -m opiniones`).
 */

/** Sephora no pregunta por piel sensible. */
export type TipoPielOpinion = Exclude<TipoPiel, "sensible">;

export interface CifrasOpinion {
  resenas: number;
  /** De 1 a 5 estrellas. */
  notaMedia: number;
  /** Porcentaje de quienes contestaron que lo recomiendan; null si nadie contestó. */
  recomiendan: number | null;
  /** Solo los tipos de piel con reseñas suficientes. */
  porTipoPiel: Partial<Record<TipoPielOpinion, { resenas: number; recomiendan: number }>>;
}

export interface CifrasConProductos extends CifrasOpinion {
  /** Productos distintos (el tamaño «Mini» cuenta como el mismo). */
  productos: number;
}

export interface Opiniones {
  fuente: {
    nombre: string;
    autoria: string;
    url: string;
    licencia: string;
    tienda: string;
    /** AAAA-MM de la reseña más antigua y más reciente usadas. */
    desde: string;
    hasta: string;
  };
  generado: string;
  /** Media de todas las reseñas de cuidado facial: la referencia para comparar. */
  general: CifrasConProductos;
  /** Productos que Sephora destaca por ese ingrediente o que lo llevan en el nombre. */
  ingredientes: Partial<Record<Ingrediente, CifrasConProductos>>;
  /** Por id de producto del catálogo, si está a la venta también en Sephora EE. UU. */
  productos: Readonly<Record<string, CifrasOpinion>>;
}
