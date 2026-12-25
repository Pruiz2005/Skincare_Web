import type { ResumenEvidencia, TipoEstudio } from "@skincare/contrato";

const NOMBRES: Record<TipoEstudio, readonly [singular: string, plural: string]> = {
  guia: ["guía clínica", "guías clínicas"],
  metaanalisis: ["metaanálisis", "metaanálisis"],
  "revision-sistematica": ["revisión sistemática", "revisiones sistemáticas"],
  "ensayo-aleatorizado": ["ensayo clínico", "ensayos clínicos"],
  revision: ["revisión", "revisiones"],
};

function enumerar(partes: readonly string[]): string {
  if (partes.length <= 1) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`;
}

/**
 * Frase para la interfaz, o null si no hay estudios revisados. Dice "que
 * hemos revisado" porque el número refleja la revisión hecha, no toda la
 * literatura: que no haya estudios aquí no significa que no haya evidencia.
 */
export function textoEvidencia(resumen: ResumenEvidencia | undefined): string | null {
  if (!resumen || resumen.total === 0) return null;
  const partes = resumen.porTipo.map(({ tipo, cantidad }) => `${cantidad} ${NOMBRES[tipo][cantidad === 1 ? 0 : 1]}`);
  const estudios = resumen.total === 1 ? "Lo respalda 1 estudio" : `Lo respaldan ${resumen.total} estudios`;
  return `${estudios} que hemos revisado: ${enumerar(partes)}.`;
}
