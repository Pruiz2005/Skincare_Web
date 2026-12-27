import type { Ingrediente } from "./ingredientes.ts";

/** Grado de respaldo de una regla. */
export type NivelEvidencia =
  | "alta" // ensayos clínicos aleatorizados o guías clínicas
  | "moderada" // ensayos pequeños o revisiones
  | "consenso"; // práctica dermatológica habitual sin ensayos específicos

export interface Referencia {
  cita: string;
  /** PMID comprobado en PubMed. */
  pmid: string;
  doi: string | null;
}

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
 * Estudio de PubMed aceptado en la revisión (pipeline de la Fase 3).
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
  /** Lo que el estudio tiene en contra o no demuestra. No cuenta como respaldo. */
  limite: { ingredientes: readonly Ingrediente[]; texto: string } | null;
  /** Fecha de la revisión. */
  revisado: string;
  /** Última fecha en que se comprobó en PubMed (incluido si está retractado). */
  comprobado: string;
}

/** Resultado en contra o con matices, con el estudio que lo dice. */
export interface LimiteEvidencia {
  texto: string;
  pmid: string;
}

export interface ResumenEvidencia {
  total: number;
  /** Recuento por tipo, de más fuerte a más débil, sin los tipos que no aparecen. */
  porTipo: readonly { tipo: TipoEstudio; cantidad: number }[];
  /** Se enseñan junto a los estudios a favor, para no contar solo la parte buena. */
  limites: readonly LimiteEvidencia[];
}
