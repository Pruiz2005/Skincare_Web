import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ConfigSupabase } from "./entorno.ts";

const TIEMPO_MAXIMO_MS = 5_000;

/**
 * Cliente de Supabase para una petición. Con `token` actúa como ese usuario (RLS);
 * sin él, como visitante. `buscar` permite probarlo sin red.
 */
export function crearCliente(
  { url, clavePublica }: ConfigSupabase,
  token?: string,
  buscar: typeof fetch = fetch,
  tiempoMaximo = TIEMPO_MAXIMO_MS,
): SupabaseClient {
  return createClient(url, clavePublica, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    // Sin reintentos: alargarían la espera más allá del tiempo máximo.
    db: { retry: false },
    global: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      fetch: (entrada, opciones) => {
        const limite = AbortSignal.timeout(tiempoMaximo);
        const signal = opciones?.signal ? AbortSignal.any([opciones.signal, limite]) : limite;
        return buscar(entrada, { ...opciones, signal });
      },
    },
  });
}
