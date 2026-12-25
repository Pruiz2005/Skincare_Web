import { textoFrecuencia } from "./dominio/etiquetas";
import type { Momento } from "./dominio/rutina";
import { codificarRutina } from "./enlace-rutina";

export interface PasoCompartido {
  titulo: string;
  /** Marca y nombre, o null si no hay ningún producto adecuado. */
  producto: string | null;
  /** Id del producto, para el enlace con la tarjeta. */
  productoId: string | null;
  frecuencia: Parameters<typeof textoFrecuencia>[0];
}

export type RutinaCompartida = Readonly<Record<Momento, readonly PasoCompartido[]>>;

export const ASUNTO_COMPARTIR = "Mi rutina de skincare";

function lista(pasos: readonly PasoCompartido[]): string {
  return pasos
    .map((p, i) => {
      const cuando = p.frecuencia.tipo === "diaria" ? "" : ` (${textoFrecuencia(p.frecuencia)})`;
      return `${i + 1}. ${p.titulo}${p.producto ? `: ${p.producto}` : ""}${cuando}`;
    })
    .join("\n");
}

/**
 * Mensaje para enviar la rutina a otra persona. Solo recibe pasos y productos, nunca
 * el perfil: así no puede incluir la edad, el tipo de piel ni ningún dato de salud.
 * El enlace lleva a la rutina con fotos; al enviarlo se ve la tarjeta del neceser.
 */
export function textoRutina(rutina: RutinaCompartida, web: string): string {
  const ids = (m: Momento) => rutina[m].flatMap((p) => p.productoId ?? []);
  const productos = { manana: ids("manana"), noche: ids("noche") };
  const hayProductos = productos.manana.length + productos.noche.length > 0;
  return [
    "Mi rutina de skincare",
    `☀️ MAÑANA\n${lista(rutina.manana)}`,
    `🌙 NOCHE\n${lista(rutina.noche)}`,
    "Está pensada para mi piel y es orientativa: no sustituye a un dermatólogo.",
    hayProductos ? `Mírala con fotos y haz tu test: ${web}r/${codificarRutina(productos)}` : `Haz tu test: ${web}`,
  ].join("\n\n");
}

export function enlaceWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

/** Los correos separan las líneas con CRLF. */
export function enlaceCorreo(texto: string): string {
  return `mailto:?subject=${encodeURIComponent(ASUNTO_COMPARTIR)}&body=${encodeURIComponent(texto.replaceAll("\n", "\r\n"))}`;
}
