import type { CifrasOpinion, TipoPielOpinion } from "@/lib/dominio/opiniones";
import type { TipoPiel } from "@/lib/dominio/perfil";

/** Diferencia (en puntos) que se considera "en la media": las cifras de Sephora se parecen mucho entre sí. */
export const MARGEN_MEDIA = 3;

const NOMBRE_PIEL: Record<TipoPielOpinion, string> = {
  seca: "piel seca",
  normal: "piel normal",
  mixta: "piel mixta",
  grasa: "piel grasa",
};

/** De qué se habla: un producto concreto o los productos que destacan un ingrediente. */
export type SujetoOpinion = { tipo: "producto" } | { tipo: "ingrediente"; nombre: string };

export interface TextoOpinion {
  /** "Lo recomienda el 83 % de 1.240 personas que lo han usado" */
  principal: string;
  /** Comparación con la media de todos los productos, o null si no hay media. */
  comparacion: string | null;
  /** Cifra para el tipo de piel del usuario, si hay datos suficientes. */
  tuPiel: string | null;
}

/** "Niacinamida (vitamina B3)" → "niacinamida"; "Vitamina C" → "vitamina C". */
function enMinuscula(nombre: string): string {
  const corto = nombre.replace(/\s*\(.*\)\s*$/, "");
  return corto.charAt(0).toLowerCase() + corto.slice(1);
}

function miles(n: number): string {
  return n.toLocaleString("es-ES");
}

function comparar(pct: number, media: number | null): string | null {
  if (media === null) return null;
  const diferencia = pct - media;
  if (Math.abs(diferencia) < MARGEN_MEDIA) return `como la media de los productos de cuidado facial (${media} %)`;
  return diferencia > 0
    ? `por encima de la media de los productos de cuidado facial (${media} %)`
    : `por debajo de la media de los productos de cuidado facial (${media} %)`;
}

/**
 * Frases para la interfaz a partir de las cifras de opinión, o null si no hay
 * porcentaje de recomendación. No juzga si el producto es bueno: solo cuenta
 * lo que dijeron quienes lo usaron y lo compara con la media.
 */
export function textoOpinion(
  sujeto: SujetoOpinion,
  cifras: CifrasOpinion,
  media: CifrasOpinion,
  tipoPiel: TipoPiel,
): TextoOpinion | null {
  if (cifras.recomiendan === null) return null;
  const personas = cifras.resenas === 1 ? "1 persona" : `${miles(cifras.resenas)} personas`;
  const principal =
    sujeto.tipo === "producto"
      ? `Lo recomienda el ${cifras.recomiendan} % de ${personas} que lo han usado`
      : `El ${cifras.recomiendan} % de ${personas} que usaron productos con ${enMinuscula(sujeto.nombre)} los recomienda`;
  const piel = tipoPiel === "sensible" ? undefined : cifras.porTipoPiel[tipoPiel];
  return {
    principal,
    comparacion: comparar(cifras.recomiendan, media.recomiendan),
    tuPiel:
      piel && tipoPiel !== "sensible"
        ? `Con ${NOMBRE_PIEL[tipoPiel]}: ${piel.recomiendan} % (${miles(piel.resenas)} opiniones)`
        : null,
  };
}
