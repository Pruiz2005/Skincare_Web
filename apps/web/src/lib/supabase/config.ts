/**
 * Configuración pública de Supabase, leída de las variables de entorno.
 *
 * Solo se usan la URL del proyecto y la clave pública (publishable/anon), que
 * pueden ir al navegador: lo que cada usuario puede leer o escribir lo decide
 * la seguridad por filas (RLS) de la base de datos, no la clave.
 */
export interface ConfigSupabase {
  url: string;
  clavePublica: string;
}

/**
 * Valida los valores de configuración. Devuelve null si faltan o no son
 * válidos (por ejemplo, en los tests o si aún no existe .env.local).
 */
export function validarConfig(url: string | undefined, clave: string | undefined): ConfigSupabase | null {
  if (!url || !clave) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.hostname !== "localhost" && u.hostname !== "127.0.0.1") return null;
  // Una clave secreta nunca debe llegar aquí: se rechaza para no usarla por error.
  if (clave.startsWith("sb_secret_")) return null;
  return { url: url.replace(/\/+$/, ""), clavePublica: clave };
}

/** Next.js sustituye estas variables al compilar, por eso se leen con su nombre literal. */
export function leerConfigSupabase(): ConfigSupabase | null {
  return validarConfig(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
