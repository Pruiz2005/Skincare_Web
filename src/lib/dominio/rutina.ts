import type { Ingrediente } from "./ingredientes";
import type { Producto } from "./producto";

export type Momento = "manana" | "noche";

/** El orden de esta lista es el orden de aplicación en la rutina. */
export const CATEGORIAS_PASO = [
  "desmaquillante",
  "limpiador",
  "serum",
  "tratamiento",
  "exfoliante",
  "hidratante",
  "fotoprotector",
] as const;
export type CategoriaPaso = (typeof CATEGORIAS_PASO)[number];

export type Frecuencia = { tipo: "diaria" } | { tipo: "semanal"; veces: number };

export type RequisitoProducto = "sin-fragancia";

export interface Paso {
  /** Identificador estable: dos reglas que añaden el mismo id se fusionan. */
  id: string;
  categoria: CategoriaPaso;
  momentos: readonly Momento[];
  titulo: string;
  instrucciones: string;
  /** El producto debe contener al menos uno (vacío = cualquiera de la categoría). */
  ingredientesRequeridos: readonly Ingrediente[];
  /** Suman puntos al elegir producto, pero no son obligatorios. */
  ingredientesPreferidos: readonly Ingrediente[];
  frecuencia: Frecuencia;
  /** Los pasos esenciales nunca se quitan por presupuesto. */
  esencial: boolean;
  /** Menor = más importante. Decide qué se quita primero si no llega el presupuesto. */
  prioridad: number;
  /** Ids de las reglas que han creado o modificado este paso. */
  reglas: readonly string[];
}

export type NivelAviso = "info" | "importante";

export interface Aviso {
  nivel: NivelAviso;
  mensaje: string;
  regla: string;
}

export interface OpcionProducto {
  producto: Producto;
  /** Ingredientes buscados por el paso que tiene el producto. */
  coincidencias: readonly Ingrediente[];
}

export interface PasoConProductos {
  paso: Paso;
  recomendado: OpcionProducto | null;
  /** Otras opciones que también caben en el presupuesto. */
  alternativas: readonly OpcionProducto[];
}

export interface Rutina {
  pasos: readonly PasoConProductos[];
  /** Pasos útiles que se dejan para más adelante (presupuesto o introducción gradual). */
  pospuestos: readonly { paso: Paso; motivo: "presupuesto" | "introduccion-gradual" }[];
  avisos: readonly Aviso[];
  coste: {
    total: number;
    presupuesto: number | null;
    /** true si ni los pasos esenciales caben en el presupuesto. */
    excedePresupuesto: boolean;
  };
  /** Ids de todas las reglas que se han aplicado. */
  reglasAplicadas: readonly string[];
}

export function pasosDelMomento(rutina: Rutina, momento: Momento): PasoConProductos[] {
  return rutina.pasos
    .filter((p) => p.paso.momentos.includes(momento))
    .sort((a, b) => CATEGORIAS_PASO.indexOf(a.paso.categoria) - CATEGORIAS_PASO.indexOf(b.paso.categoria));
}
