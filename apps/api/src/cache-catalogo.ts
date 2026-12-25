import type { RespuestaCatalogo } from "@skincare/contrato";
import type { Catalogo } from "./catalogo.ts";
import { PRODUCTOS } from "./datos/productos.ts";

const HORA = 60 * 60_000;
const REINTENTO = 5 * 60_000;

/**
 * Catálogo con caché en memoria de una hora. Si Supabase no está configurado (`leer`
 * es null), falla o está vacío (p. ej. el proyecto gratuito en pausa), se usa el archivo
 * y se reintenta a los cinco minutos.
 */
export function crearCatalogo(
  leer: (() => Promise<Catalogo>) | null,
  ahora: () => number = Date.now,
): () => Promise<RespuestaCatalogo> {
  let guardado: { respuesta: RespuestaCatalogo; caduca: number } | null = null;
  let enCurso: Promise<RespuestaCatalogo> | null = null;

  async function consultar(): Promise<RespuestaCatalogo> {
    if (leer) {
      try {
        const { productos, descartados } = await leer();
        for (const d of descartados) console.warn(`[catálogo] Producto descartado ${d.id}: ${d.motivo}`);
        if (productos.length > 0) return { productos, origen: "supabase" };
        console.warn("[catálogo] Supabase no tiene productos; se usa el archivo.");
      } catch (error) {
        console.error("[catálogo] No se pudo leer Supabase; se usa el archivo.", error);
      }
    }
    return { productos: PRODUCTOS, origen: "archivo" };
  }

  async function renovar(): Promise<RespuestaCatalogo> {
    const respuesta = await consultar();
    guardado = { respuesta, caduca: ahora() + (respuesta.origen === "supabase" ? HORA : REINTENTO) };
    enCurso = null;
    return respuesta;
  }

  return async () => {
    if (guardado && ahora() < guardado.caduca) return guardado.respuesta;
    // Las peticiones simultáneas esperan a la misma lectura.
    enCurso ??= renovar();
    return enCurso;
  };
}
