import { textoFrecuencia } from "./dominio/etiquetas";
import type { Momento } from "./dominio/rutina";

export interface PasoCompartido {
  titulo: string;
  /** Marca y nombre, o null si no hay ningún producto adecuado. */
  producto: string | null;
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
 */
export function textoRutina(rutina: RutinaCompartida, web: string): string {
  return [
    "Mi rutina de skincare",
    `☀️ MAÑANA\n${lista(rutina.manana)}`,
    `🌙 NOCHE\n${lista(rutina.noche)}`,
    "Está pensada para mi piel y es orientativa: no sustituye a un dermatólogo.",
    `Haz el test y descubre la tuya: ${web}`,
  ].join("\n\n");
}

export function enlaceWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

/** Los correos separan las líneas con CRLF. */
export function enlaceCorreo(texto: string): string {
  return `mailto:?subject=${encodeURIComponent(ASUNTO_COMPARTIR)}&body=${encodeURIComponent(texto.replaceAll("\n", "\r\n"))}`;
}
