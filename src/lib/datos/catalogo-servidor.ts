import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { PRODUCTOS } from "@/data/productos";
import type { Producto } from "@/lib/dominio/producto";
import { leerConfigSupabase } from "@/lib/supabase/config";
import { leerCatalogo } from "./productos";

export interface CatalogoServidor {
  productos: readonly Producto[];
  /** De dónde sale: Supabase o, como respaldo, el archivo src/data/productos.ts. */
  origen: "supabase" | "archivo";
}

/** Etiqueta de caché: `revalidateTag(ETIQUETA_CATALOGO)` fuerza a releer el catálogo. */
export const ETIQUETA_CATALOGO = "catalogo";

/**
 * Catálogo para las páginas, leído en el servidor y guardado en caché una hora.
 *
 * Si Supabase no está configurado, falla o aún no tiene productos (por
 * ejemplo, si el proyecto gratuito está en pausa por inactividad), se usa el
 * archivo del repositorio para que la app siga funcionando, y la caché dura
 * solo unos minutos para volver a intentarlo pronto.
 */
export async function obtenerCatalogo(): Promise<CatalogoServidor> {
  "use cache";
  cacheTag(ETIQUETA_CATALOGO);

  const config = leerConfigSupabase();
  if (config) {
    try {
      const cliente = createClient(config.url, config.clavePublica, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { productos, descartados } = await leerCatalogo(cliente);
      for (const d of descartados) console.warn(`[catálogo] Producto descartado ${d.id}: ${d.motivo}`);
      if (productos.length > 0) {
        cacheLife("hours");
        return { productos, origen: "supabase" };
      }
      console.warn("[catálogo] Supabase no tiene productos todavía; se usa el archivo.");
    } catch (error) {
      console.error("[catálogo] No se pudo leer Supabase; se usa el archivo.", error);
    }
  }
  cacheLife("minutes");
  return { productos: PRODUCTOS, origen: "archivo" };
}
