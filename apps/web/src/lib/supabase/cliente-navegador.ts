import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { leerConfigSupabase } from "./config";

let cliente: SupabaseClient | null | undefined;

/**
 * Cliente de Supabase para el navegador (uno solo para toda la app).
 *
 * La sesión se guarda en el navegador y el enlace mágico usa el flujo PKCE:
 * al volver del correo con `?code=...`, el cliente lo canjea solo por una
 * sesión y quita el código de la URL. Devuelve null si Supabase no está
 * configurado; entonces la app funciona igual, pero sin cuentas.
 */
export function clienteNavegador(): SupabaseClient | null {
  if (cliente !== undefined) return cliente;
  const config = leerConfigSupabase();
  cliente = config
    ? createClient(config.url, config.clavePublica, {
        auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null;
  return cliente;
}
