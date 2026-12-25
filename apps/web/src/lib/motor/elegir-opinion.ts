import type { Opinion } from "@/lib/dominio/opiniones";
import type { TipoPiel } from "@/lib/dominio/perfil";

/** La opinión de alguien con el mismo tipo de piel o, si no la hay, la primera. Null si no hay ninguna. */
export function elegirOpinion(opiniones: readonly Opinion[] | undefined, tipoPiel: TipoPiel): Opinion | null {
  return opiniones?.find((o) => o.tipoPiel === tipoPiel) ?? opiniones?.[0] ?? null;
}

/** "Niacinamida (vitamina B3)" → "niacinamida"; "Vitamina C" → "vitamina C". */
export function ingredienteEnFrase(nombre: string): string {
  const corto = nombre.replace(/\s*\(.*\)\s*$/, "");
  return corto.charAt(0).toLowerCase() + corto.slice(1);
}
