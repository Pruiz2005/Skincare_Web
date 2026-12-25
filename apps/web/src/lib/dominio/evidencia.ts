import type { Ingrediente } from "./ingredientes";
import type { NivelEvidencia } from "./regla";

/**
 * Tipos de estudio, de más fuerte a más débil. Deben coincidir con
 * `TipoEstudio` en pipeline/evidencia/clasificar.py (lo comprueba un test).
 */
export const TIPOS_ESTUDIO = ["guia", "metaanalisis", "revision-sistematica", "ensayo-aleatorizado", "revision"] as const;
export type TipoEstudio = (typeof TIPOS_ESTUDIO)[number];

export const NOMBRE_TIPO_ESTUDIO: Record<TipoEstudio, string> = {
  guia: "Guía clínica",
  metaanalisis: "Metaanálisis",
  "revision-sistematica": "Revisión sistemática",
  "ensayo-aleatorizado": "Ensayo clínico aleatorizado",
  revision: "Revisión",
};

/**
 * Estudio de PubMed aceptado en la revisión humana (pipeline de la Fase 3).
 * Solo llegan aquí los aceptados y no retractados.
 */
export interface Estudio {
  pmid: string;
  cita: string;
  doi: string | null;
  anio: number | null;
  tipo: TipoEstudio;
  /** "consenso" no aplica a un estudio concreto. */
  nivel: Exclude<NivelEvidencia, "consenso">;
  /** Reglas e ingredientes que respalda, según las búsquedas en que apareció. */
  reglas: readonly string[];
  ingredientes: readonly Ingrediente[];
  /** Fecha de la revisión humana. */
  revisado: string;
  /** Última fecha en que se comprobó en PubMed (incluido si está retractado). */
  comprobado: string;
}
