/** Opciones rápidas de presupuesto total para la rutina (euros). `null` = sin límite. */
export const OPCIONES_PRESUPUESTO: readonly { valor: number | null; etiqueta: string; pista: string }[] = [
  { valor: 30, etiqueta: "Hasta 30 €", pista: "Lo básico, sobre todo supermercado" },
  { valor: 50, etiqueta: "Hasta 50 €", pista: "Básicos y algún tratamiento" },
  { valor: 80, etiqueta: "Hasta 80 €", pista: "Rutina completa con farmacia" },
  { valor: 120, etiqueta: "Hasta 120 €", pista: "Más opciones de gama alta" },
  { valor: null, etiqueta: "Sin límite", pista: "Te enseñamos lo más adecuado" },
];
