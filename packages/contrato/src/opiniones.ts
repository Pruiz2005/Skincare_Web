import type { Ingrediente } from "./ingredientes.ts";
import type { TipoPiel } from "./perfil.ts";

/**
 * Opiniones reales de clientes: fragmentos cortos y traducidos de reseñas de
 * Sephora EE. UU. No son evidencia científica: se muestran aparte de los
 * estudios y no intervienen en el motor de reglas. Se generan en pipeline/
 * (`python -m opiniones`).
 */

/** Sephora no pregunta por piel sensible. */
export type TipoPielOpinion = Exclude<TipoPiel, "sensible">;

export interface Opinion {
  /** Fragmento traducido al español. */
  texto: string;
  /** Producto del que habla, si no es el del catálogo sino otro con el mismo ingrediente. */
  sobre: { nombre: string; ingrediente: Ingrediente } | null;
  tipoPiel: TipoPielOpinion | null;
  anio: number;
}

export interface Opiniones {
  fuente: {
    nombre: string;
    autoria: string;
    url: string;
    licencia: string;
    tienda: string;
  };
  /** Por id de producto del catálogo. */
  productos: Readonly<Record<string, readonly Opinion[]>>;
}
