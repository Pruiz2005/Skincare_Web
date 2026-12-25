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
