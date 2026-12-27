import type { SupabaseClient } from "@supabase/supabase-js";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import {
  type ErrorApi,
  type EvidenciaPorIngrediente,
  INGREDIENTES,
  leerRutinaNueva,
  type Opiniones,
  type RespuestaCatalogo,
  type ResumenDatos,
  RUTAS_API,
} from "@skincare/contrato";
import { ESTUDIOS } from "./datos/evidencia.ts";
import { OPINIONES } from "./datos/opiniones.ts";
import { resumirEvidencia } from "./resumen-evidencia.ts";
import { guardarRutina } from "./rutinas.ts";

export interface Dependencias {
  origenesWeb: readonly string[];
  obtenerCatalogo: () => Promise<RespuestaCatalogo>;
  /** Cliente de Supabase que actúa como el usuario del token. Null si no está configurado. */
  clienteDeUsuario: ((token: string) => SupabaseClient) | null;
}

const MAXIMO_CUERPO = 20 * 1024;

/** Evidencia y opiniones solo cambian al publicar la API. */
const CACHE_FIJA = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";
const CACHE_CATALOGO = "public, max-age=300, s-maxage=600, stale-while-revalidate=3600";
/** Con el archivo de respaldo, corta: Supabase puede volver en cualquier momento. */
const CACHE_RESPALDO = "public, max-age=60";

const EVIDENCIA: EvidenciaPorIngrediente = Object.fromEntries(
  INGREDIENTES.map((i) => [i, resumirEvidencia(i, ESTUDIOS)] as const).filter(([, r]) => r.total > 0 || r.limites.length > 0),
);

function fallo(c: Context, estado: 400 | 401 | 404 | 413 | 500 | 503, error: string) {
  return c.json({ error } satisfies ErrorApi, estado, { "Cache-Control": "no-store" });
}

function leerToken(cabecera: string | undefined): string | null {
  return /^Bearer +([\w.~+/-]+=*)$/i.exec(cabecera ?? "")?.[1] ?? null;
}

/** La API completa, sin leer el entorno ni abrir puertos: se prueba con `app.request()`. */
export function crearApp({ origenesWeb, obtenerCatalogo, clienteDeUsuario }: Dependencias): Hono {
  const app = new Hono();

  app.use(
    cors({
      origin: [...origenesWeb],
      allowMethods: ["GET", "POST"],
      allowHeaders: ["Authorization", "Content-Type"],
      maxAge: 3600,
    }),
  );

  app.notFound((c) => fallo(c, 404, "Esta ruta no existe."));
  app.onError((error, c) => {
    // Solo el tipo y la ruta: el mensaje podría arrastrar datos de la petición.
    console.error(`[api] ${error.name} en ${c.req.method} ${c.req.path}`);
    return fallo(c, 500, "Algo ha fallado en el servidor. Inténtalo de nuevo más tarde.");
  });

  app.get(RUTAS_API.catalogo, async (c) => {
    const catalogo = await obtenerCatalogo();
    c.header("Cache-Control", catalogo.origen === "supabase" ? CACHE_CATALOGO : CACHE_RESPALDO);
    return c.json(catalogo satisfies RespuestaCatalogo);
  });

  app.get(RUTAS_API.resumen, async (c) => {
    const { productos, origen } = await obtenerCatalogo();
    c.header("Cache-Control", origen === "supabase" ? CACHE_CATALOGO : CACHE_RESPALDO);
    return c.json({ productos: productos.length, estudios: ESTUDIOS.length } satisfies ResumenDatos);
  });

  app.get(RUTAS_API.evidencia, (c) => {
    c.header("Cache-Control", CACHE_FIJA);
    return c.json(EVIDENCIA);
  });

  app.get(RUTAS_API.opiniones, (c) => {
    c.header("Cache-Control", CACHE_FIJA);
    return c.json(OPINIONES satisfies Opiniones);
  });

  app.post(
    RUTAS_API.rutinas,
    async (c, next) => (leerToken(c.req.header("Authorization")) ? next() : fallo(c, 401, "Inicia sesión para guardar tu rutina.")),
    bodyLimit({ maxSize: MAXIMO_CUERPO, onError: (c) => fallo(c, 413, "La rutina ocupa demasiado.") }),
    async (c) => {
      // Se valida antes de tocar Supabase: un dato de salud no sale de aquí.
      let cuerpo: unknown;
      try {
        cuerpo = JSON.parse(await c.req.text());
      } catch {
        cuerpo = null;
      }
      const rutina = leerRutinaNueva(cuerpo);
      if (!rutina) return fallo(c, 400, "Los datos de la rutina no son válidos.");

      const token = leerToken(c.req.header("Authorization"));
      if (!token) return fallo(c, 401, "Inicia sesión para guardar tu rutina.");
      if (!clienteDeUsuario) return fallo(c, 503, "Ahora mismo no se pueden guardar rutinas.");

      const cliente = clienteDeUsuario(token);
      const { data, error } = await cliente.auth.getUser(token);
      if (error) {
        // Un 4xx es un token no válido; lo demás, que Supabase no responde o va saturado.
        const estado = error.status ?? 0;
        return estado >= 400 && estado < 500 && estado !== 429
          ? fallo(c, 401, "Tu sesión ha caducado. Vuelve a iniciar sesión.")
          : fallo(c, 503, "Ahora mismo no se pueden guardar rutinas.");
      }

      try {
        await guardarRutina(cliente, data.user.id, rutina);
      } catch (e) {
        console.error(`[rutinas] ${e instanceof Error ? e.message : "Error desconocido"}`);
        return fallo(c, 500, "No se ha podido guardar la rutina. Inténtalo de nuevo.");
      }
      return c.json({ ok: true }, 201, { "Cache-Control": "no-store" });
    },
  );

  return app;
}
