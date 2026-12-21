import { TIPOS_ESTUDIO, type Estudio, type TipoEstudio } from "@/lib/dominio/evidencia";
import type { Ingrediente } from "@/lib/dominio/ingredientes";

const NOMBRES: Record<TipoEstudio, readonly [singular: string, plural: string]> = {
  guia: ["guía clínica", "guías clínicas"],
  metaanalisis: ["metaanálisis", "metaanálisis"],
  "revision-sistematica": ["revisión sistemática", "revisiones sistemáticas"],
  "ensayo-aleatorizado": ["ensayo clínico", "ensayos clínicos"],
  revision: ["revisión", "revisiones"],
};

export interface ResumenEvidencia {
  total: number;
  /** Recuento por tipo, de más fuerte a más débil, sin los tipos que no aparecen. */
  porTipo: readonly { tipo: TipoEstudio; cantidad: number }[];
}

export function resumirEvidencia(ingrediente: Ingrediente, estudios: readonly Estudio[]): ResumenEvidencia {
  const delIngrediente = estudios.filter((e) => e.ingredientes.includes(ingrediente));
  const porTipo = TIPOS_ESTUDIO.map((tipo) => ({
    tipo,
    cantidad: delIngrediente.filter((e) => e.tipo === tipo).length,
  })).filter((t) => t.cantidad > 0);
  return { total: delIngrediente.length, porTipo };
}

function enumerar(partes: readonly string[]): string {
  if (partes.length <= 1) return partes.join("");
  return `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`;
}

/**
 * Frase para la interfaz, o null si no hay estudios revisados. Dice "que
 * hemos revisado" porque el número refleja la revisión hecha, no toda la
 * literatura: que no haya estudios aquí no significa que no haya evidencia.
 */
export function textoEvidencia(resumen: ResumenEvidencia): string | null {
  if (resumen.total === 0) return null;
  const partes = resumen.porTipo.map(({ tipo, cantidad }) => `${cantidad} ${NOMBRES[tipo][cantidad === 1 ? 0 : 1]}`);
  const estudios = resumen.total === 1 ? "Lo respalda 1 estudio" : `Lo respaldan ${resumen.total} estudios`;
  return `${estudios} que hemos revisado: ${enumerar(partes)}.`;
}
