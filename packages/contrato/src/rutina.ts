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
