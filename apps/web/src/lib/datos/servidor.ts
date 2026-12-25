import type { EvidenciaPorIngrediente, Opiniones, RespuestaCatalogo, ResumenDatos } from "@skincare/contrato";
import { cacheLife } from "next/cache";
import { pedirCatalogo, pedirEvidencia, pedirOpiniones, pedirResumen } from "./api";

/**
 * Los perfiles "hours" y "minutes" de Next caducan al cabo de un día y de una hora: con
 * pocas visitas, una API caída dejaría la web sin datos. Se guardan una semana de reserva.
 */
const RESERVA = 7 * 24 * 60 * 60;
const HORAS = { stale: 5 * 60, revalidate: 60 * 60, expire: RESERVA };
const MINUTOS = { stale: 5 * 60, revalidate: 60, expire: RESERVA };

/**
 * Única puerta de las páginas a los datos: los pide a la API y los guarda en caché.
 *
 * Si la API falla, el error se lanza a propósito, sin datos de reserva. Al compilar, la
 * compilación se detiene en vez de publicar una página vacía; con la web ya publicada,
 * Next sigue sirviendo los últimos datos buenos y lo reintenta en la siguiente visita.
 */
export async function obtenerCatalogo(): Promise<RespuestaCatalogo> {
  "use cache";
  const catalogo = await pedirCatalogo();
  // "archivo" es la copia de respaldo de la API: se vuelve a preguntar pronto.
  cacheLife(catalogo.origen === "archivo" ? MINUTOS : HORAS);
  return catalogo;
}

export async function obtenerEvidencia(): Promise<EvidenciaPorIngrediente> {
  "use cache";
  cacheLife(HORAS);
  return pedirEvidencia();
}

export async function obtenerOpiniones(): Promise<Opiniones> {
  "use cache";
  cacheLife(HORAS);
  return pedirOpiniones();
}

export async function obtenerResumen(): Promise<ResumenDatos> {
  "use cache";
  cacheLife(HORAS);
  return pedirResumen();
}
