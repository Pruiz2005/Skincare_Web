/** Configuración pública de Supabase: lo que puede hacer cada usuario lo decide la RLS, no la clave. */
export interface ConfigSupabase {
  url: string;
  clavePublica: string;
}

export interface Entorno {
  /** Null si falta o no es válida: la API sirve el catálogo del archivo y no guarda rutinas. */
  supabase: ConfigSupabase | null;
  origenesWeb: readonly string[];
  puerto: number;
  /** Problemas de configuración para el registro. Nunca incluyen las claves. */
  avisos: readonly string[];
}

const ORIGEN_LOCAL = "http://localhost:3000";
const PUERTO_LOCAL = 4000;

/** Las claves antiguas de Supabase son JWT: la secreta lleva el rol service_role. */
function esClaveSecreta(clave: string): boolean {
  if (clave.startsWith("sb_secret_")) return true;
  const contenido = clave.split(".")[1];
  if (!contenido) return false;
  try {
    const datos: unknown = JSON.parse(Buffer.from(contenido, "base64url").toString("utf8"));
    return typeof datos === "object" && datos !== null && "role" in datos && datos.role === "service_role";
  } catch {
    return false;
  }
}

function leerUrl(texto: string): URL | null {
  try {
    const url = new URL(texto);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return url.protocol === "https:" || (url.protocol === "http:" && local) ? url : null;
  } catch {
    return null;
  }
}

export function leerEntorno(env: Readonly<Record<string, string | undefined>>): Entorno {
  const avisos: string[] = [];

  let supabase: ConfigSupabase | null = null;
  const url = env.SUPABASE_URL?.trim();
  const clave = env.SUPABASE_ANON_KEY?.trim();
  if (!url || !clave) avisos.push("Supabase sin configurar (SUPABASE_URL y SUPABASE_ANON_KEY).");
  else if (!leerUrl(url)) avisos.push("SUPABASE_URL no es una URL https válida; no se usa Supabase.");
  else if (esClaveSecreta(clave)) avisos.push("SUPABASE_ANON_KEY es una clave secreta; no se usa. Pon la pública.");
  else supabase = { url: url.replace(/\/+$/, ""), clavePublica: clave };

  const origenesWeb: string[] = [];
  for (const texto of (env.ORIGENES_WEB?.trim() || ORIGEN_LOCAL).split(",").map((o) => o.trim()).filter(Boolean)) {
    const origen = leerUrl(texto);
    // Un comodín o una ruta serían un error de configuración: el navegador envía solo el origen.
    if (origen && origen.pathname === "/" && !texto.includes("*")) origenesWeb.push(origen.origin);
    else avisos.push(`ORIGENES_WEB: se ignora un origen no válido: ${texto}`);
  }

  let puerto = PUERTO_LOCAL;
  if (env.PUERTO?.trim()) {
    const n = Number(env.PUERTO);
    if (Number.isInteger(n) && n > 0 && n < 65_536) puerto = n;
    else avisos.push(`PUERTO no válido; se usa ${PUERTO_LOCAL}.`);
  }

  return { supabase, origenesWeb, puerto, avisos };
}
