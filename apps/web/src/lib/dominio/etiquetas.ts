import type { CanalVenta } from "./producto";
import type { ExperienciaActivos, Objetivo, Problema, RangoEdad, TipoPiel } from "./perfil";
import type { Frecuencia, Momento } from "./rutina";
import type { NivelEvidencia } from "./regla";

/** Textos que ve el usuario para cada opción del dominio. */

export const ETIQUETA_EDAD: Record<RangoEdad, string> = {
  "menor-18": "Menos de 18",
  "18-24": "18-24",
  "25-34": "25-34",
  "35-44": "35-44",
  "45-54": "45-54",
  "55-mas": "55 o más",
};

export const INFO_TIPO_PIEL: Record<TipoPiel, { nombre: string; pista: string }> = {
  seca: { nombre: "Seca", pista: "Tirante después de lavarla, a veces áspera o con descamación." },
  normal: { nombre: "Normal", pista: "Ni tirante ni brillante; casi nunca da problemas." },
  mixta: { nombre: "Mixta", pista: "Brillo en frente, nariz y barbilla; mejillas normales o secas." },
  grasa: { nombre: "Grasa", pista: "Brillo en toda la cara a media mañana, poros visibles." },
  sensible: { nombre: "Sensible", pista: "Se irrita, pica o enrojece con facilidad con productos nuevos." },
};

export const ETIQUETA_PROBLEMA: Record<Problema, string> = {
  acne: "Granos o acné",
  manchas: "Manchas",
  rojeces: "Rojeces",
  arrugas: "Arrugas o líneas de expresión",
  deshidratacion: "Piel deshidratada o apagada",
  poros: "Poros dilatados o puntos negros",
  textura: "Textura irregular",
};

export const ETIQUETA_OBJETIVO: Record<Objetivo, string> = {
  "prevenir-envejecimiento": "Prevenir el envejecimiento",
  luminosidad: "Más luminosidad",
  "controlar-brillos": "Controlar los brillos",
  "calmar-piel": "Calmar la piel",
  "rutina-sencilla": "Una rutina sencilla, con pocos pasos",
};

export const INFO_EXPERIENCIA: Record<ExperienciaActivos, { nombre: string; pista: string }> = {
  ninguna: { nombre: "Nunca he usado", pista: "Ni retinol, ni ácidos, ni vitamina C." },
  algo: { nombre: "He usado alguno", pista: "He probado algún sérum o exfoliante." },
  avanzada: { nombre: "Uso varios", pista: "Mi piel ya está acostumbrada a los activos." },
};

export const ETIQUETA_MOMENTO: Record<Momento, string> = {
  manana: "Mañana",
  noche: "Noche",
};

export const ETIQUETA_CANAL: Record<CanalVenta, string> = {
  farmacia: "Farmacia",
  supermercado: "Supermercado",
  perfumeria: "Perfumería",
  online: "Online",
};

export const ETIQUETA_EVIDENCIA: Record<NivelEvidencia, string> = {
  alta: "Evidencia alta",
  moderada: "Evidencia moderada",
  consenso: "Consenso dermatológico",
};

export function textoFrecuencia(f: Frecuencia): string {
  if (f.tipo === "diaria") return "Todos los días";
  return f.veces === 1 ? "1 vez por semana" : `${f.veces} veces por semana`;
}

export function formatearEuros(euros: number): string {
  return euros.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: euros % 1 === 0 ? 0 : 2 });
}
