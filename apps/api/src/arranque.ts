import type { Hono } from "hono";
import { crearApp } from "./app.ts";
import { crearCatalogo } from "./cache-catalogo.ts";
import { leerCatalogo } from "./catalogo.ts";
import type { Entorno } from "./entorno.ts";
import { crearCliente } from "./supabase.ts";

/** Une la app con Supabase según el entorno. Lo usan el servidor local y Vercel. */
export function arrancarApp({ supabase, origenesWeb, avisos }: Entorno): Hono {
  for (const aviso of avisos) console.warn(`[entorno] ${aviso}`);
  return crearApp({
    origenesWeb,
    obtenerCatalogo: crearCatalogo(supabase && (() => leerCatalogo(crearCliente(supabase)))),
    clienteDeUsuario: supabase && ((token) => crearCliente(supabase, token)),
  });
}
