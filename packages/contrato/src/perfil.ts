/**
 * Perfil del usuario: lo que se recoge en el cuestionario.
 *
 * Las listas `as const` son la única fuente de verdad: de ellas salen los
 * tipos, las opciones del cuestionario y la validación de lo que se lee de
 * localStorage.
 */

export const RANGOS_EDAD = ["menor-18", "18-24", "25-34", "35-44", "45-54", "55-mas"] as const;
export type RangoEdad = (typeof RANGOS_EDAD)[number];

export const TIPOS_PIEL = ["seca", "normal", "mixta", "grasa", "sensible"] as const;
export type TipoPiel = (typeof TIPOS_PIEL)[number];

export const PROBLEMAS = [
  "acne",
  "manchas",
  "rojeces",
  "arrugas",
  "deshidratacion",
  "poros",
  "textura",
] as const;
export type Problema = (typeof PROBLEMAS)[number];

export const OBJETIVOS = [
  "prevenir-envejecimiento",
  "luminosidad",
  "controlar-brillos",
  "calmar-piel",
  "rutina-sencilla",
] as const;
export type Objetivo = (typeof OBJETIVOS)[number];

export const EXPERIENCIAS_ACTIVOS = ["ninguna", "algo", "avanzada"] as const;
export type ExperienciaActivos = (typeof EXPERIENCIAS_ACTIVOS)[number];

export interface Perfil {
  edad: RangoEdad;
  tipoPiel: TipoPiel;
  problemas: readonly Problema[];
  objetivos: readonly Objetivo[];
  embarazoOLactancia: boolean;
  /** Tratamiento con isotretinoína oral (Roacután y similares) ahora mismo. */
  isotretinoinaOral: boolean;
  usaMaquillaje: boolean;
  experienciaActivos: ExperienciaActivos;
  /** Presupuesto máximo para toda la rutina, en euros. `null` = sin límite. */
  presupuestoMaximo: number | null;
}

/**
 * Campos del perfil que son datos de salud (RGPD, art. 9). Decisión del
 * proyecto: se quedan solo en el navegador y nunca se envían al servidor.
 */
export const CAMPOS_SALUD = ["embarazoOLactancia", "isotretinoinaOral"] as const satisfies readonly (keyof Perfil)[];
export type CampoSalud = (typeof CAMPOS_SALUD)[number];

/** Perfil apto para guardarse en el servidor: sin datos de salud. */
export type PerfilSinSalud = Omit<Perfil, CampoSalud>;

export function quitarDatosDeSalud(perfil: Perfil): PerfilSinSalud {
  // Se construye campo a campo (no con "...resto") para que un campo de salud
  // añadido en el futuro no se cuele sin pasar por aquí.
  return {
    edad: perfil.edad,
    tipoPiel: perfil.tipoPiel,
    problemas: perfil.problemas,
    objetivos: perfil.objetivos,
    usaMaquillaje: perfil.usaMaquillaje,
    experienciaActivos: perfil.experienciaActivos,
    presupuestoMaximo: perfil.presupuestoMaximo,
  };
}

/** Orden de los rangos de edad, para comparar ("a partir de 25"). */
export function edadMinima(rango: RangoEdad): number {
  const minimos: Record<RangoEdad, number> = {
    "menor-18": 0,
    "18-24": 18,
    "25-34": 25,
    "35-44": 35,
    "45-54": 45,
    "55-mas": 55,
  };
  return minimos[rango];
}

export function tieneProblema(perfil: Perfil, problema: Problema): boolean {
  return perfil.problemas.includes(problema);
}

export function tieneObjetivo(perfil: Perfil, objetivo: Objetivo): boolean {
  return perfil.objetivos.includes(objetivo);
}

export function esPielSensible(perfil: Perfil): boolean {
  return perfil.tipoPiel === "sensible" || tieneProblema(perfil, "rojeces");
}
