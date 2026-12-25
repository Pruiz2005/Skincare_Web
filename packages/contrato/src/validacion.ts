/** Piezas para validar datos desconocidos (respuestas de red, filas, localStorage). */

export function esUno<T extends string>(valores: readonly T[], x: unknown): x is T {
  return typeof x === "string" && (valores as readonly string[]).includes(x);
}

/** La lista tipada, o null si no es una lista o algún elemento no está permitido. */
export function listaDe<T extends string>(valores: readonly T[], x: unknown): T[] | null {
  if (!Array.isArray(x)) return null;
  const filtrada = x.filter((v): v is T => esUno(valores, v));
  return filtrada.length === x.length ? filtrada : null;
}

export function esObjeto(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

/** Texto con algo más que espacios. */
export function esTexto(x: unknown): x is string {
  return typeof x === "string" && x.trim() !== "";
}

/** Fecha AAAA-MM-DD. */
export function esFecha(x: unknown): x is string {
  return typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
}
