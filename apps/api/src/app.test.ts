import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CAMPOS_SALUD,
  leerCatalogo,
  leerEvidencia,
  leerOpiniones,
  leerResumen,
  type RespuestaCatalogo,
  RUTAS_API,
} from "@skincare/contrato";
import { crearApp } from "./app.ts";
import { ESTUDIOS } from "./datos/evidencia.ts";
import { OPINIONES } from "./datos/opiniones.ts";
import { PRODUCTOS } from "./datos/productos.ts";
import { crearCliente } from "./supabase.ts";

const WEB = "http://localhost:3000";
const TOKEN = "cabecera.contenido.firma";
const CONFIG = { url: "https://prueba.supabase.co", clavePublica: "sb_publishable_x" };
const RUTINA = {
  nombre: "Invierno",
  perfil: {
    edad: "25-34",
    tipoPiel: "mixta",
    problemas: ["acne"],
    objetivos: [],
    usaMaquillaje: false,
    experienciaActivos: "algo",
    presupuestoMaximo: 50,
  },
  pasos: [{ paso: "limpiador", productoId: "cerave-sa-limpiador" }],
  totalEuros: 12.5,
};

interface Llamada {
  metodo: string;
  ruta: string;
  autorizacion: string | null;
  cuerpo: unknown;
}

/** La app con el cliente real de Supabase y una red falsa que apunta cada llamada. */
function preparar(responder: (ruta: string) => Response | Promise<Response> = respuestaNormal) {
  const llamadas: Llamada[] = [];
  const red: typeof fetch = async (entrada, opciones) => {
    const p = new Request(entrada, opciones);
    const { pathname } = new URL(p.url);
    const texto = await p.text();
    llamadas.push({
      metodo: p.method,
      ruta: pathname,
      autorizacion: p.headers.get("authorization"),
      cuerpo: texto ? JSON.parse(texto) : null,
    });
    return responder(pathname);
  };
  const app = crearApp({
    origenesWeb: [WEB],
    obtenerCatalogo: async () => ({ productos: PRODUCTOS, origen: "supabase" }),
    clienteDeUsuario: (token) => crearCliente(CONFIG, token, red),
  });
  return { app, llamadas };
}

function respuestaNormal(ruta: string): Response {
  if (ruta === "/auth/v1/user") return Response.json({ id: "usuario-1", email: "persona@ejemplo.es" });
  return new Response(null, { status: 201 });
}

function peticion(cuerpo: unknown, cabeceras: Record<string, string> = { Authorization: `Bearer ${TOKEN}` }): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabeceras },
    body: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
  };
}

async function esperarError(r: Response, estado: number) {
  expect(r.status).toBe(estado);
  expect(await r.json()).toEqual({ error: expect.any(String) });
  expect(r.headers.get("cache-control")).toBe("no-store");
}

let registro: string[];
beforeEach(() => {
  registro = [];
  for (const nivel of ["log", "warn", "error"] as const) {
    vi.spyOn(console, nivel).mockImplementation((...datos: unknown[]) => void registro.push(datos.map(String).join(" ")));
  }
});
afterEach(() => void vi.restoreAllMocks());

describe("GET", () => {
  it("los lectores del contrato aceptan cada respuesta sin perder nada", async () => {
    const { app } = preparar();
    const pedir = async (ruta: string): Promise<unknown> => {
      const r = await app.request(ruta);
      expect(r.status).toBe(200);
      expect(r.headers.get("cache-control")).toMatch(/^public, max-age=/);
      return r.json();
    };
    const catalogo = await pedir(RUTAS_API.catalogo);
    expect(leerCatalogo(catalogo)).toEqual(catalogo);
    expect(catalogo).toEqual({ productos: PRODUCTOS, origen: "supabase" });

    const evidencia = await pedir(RUTAS_API.evidencia);
    expect(leerEvidencia(evidencia)).toEqual(evidencia);
    const totales = Object.values(leerEvidencia(evidencia) ?? {}).map((r) => r.total);
    expect(totales.length).toBeGreaterThan(0);
    expect(totales.every((t) => t > 0)).toBe(true);

    const opiniones = await pedir(RUTAS_API.opiniones);
    expect(leerOpiniones(opiniones)).toEqual(opiniones);
    expect(opiniones).toEqual(OPINIONES);

    const resumen = await pedir(RUTAS_API.resumen);
    expect(leerResumen(resumen)).toEqual(resumen);
    expect(resumen).toEqual({ productos: PRODUCTOS.length, estudios: ESTUDIOS.length });
  });

  it("con el archivo de respaldo la caché es más corta", async () => {
    const app = crearApp({
      origenesWeb: [WEB],
      obtenerCatalogo: async () => ({ productos: PRODUCTOS, origen: "archivo" }),
      clienteDeUsuario: null,
    });
    const r = await app.request(RUTAS_API.catalogo);
    expect(r.headers.get("cache-control")).toBe("public, max-age=60");
  });

  it("responde 404 y 500 sin detalles internos", async () => {
    await esperarError(await preparar().app.request("/otra"), 404);
    const app = crearApp({
      origenesWeb: [WEB],
      obtenerCatalogo: (): Promise<RespuestaCatalogo> => Promise.reject(new Error("detalle interno")),
      clienteDeUsuario: null,
    });
    const r = await app.request(RUTAS_API.catalogo, { headers: { Origin: WEB } });
    expect(await r.clone().text()).not.toContain("detalle interno");
    expect(r.headers.get("access-control-allow-origin")).toBe(WEB);
    await esperarError(r, 500);
  });
});

describe("CORS", () => {
  const previa = (origen: string) => ({
    method: "OPTIONS",
    headers: {
      Origin: origen,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  });

  it("permite la web, solo con GET y POST y las cabeceras necesarias", async () => {
    const { app } = preparar();
    const r = await app.request(RUTAS_API.rutinas, previa(WEB));
    expect(r.status).toBe(204);
    expect(r.headers.get("access-control-allow-origin")).toBe(WEB);
    expect(r.headers.get("access-control-allow-methods")).toBe("GET,POST");
    expect(r.headers.get("access-control-allow-headers")).toBe("Authorization,Content-Type");
  });

  it("no da permiso a otros orígenes, y la caché distingue por origen", async () => {
    const { app } = preparar();
    const otro = "https://otra-web.es";
    for (const opciones of [previa(otro), { headers: { Origin: otro } }, {}]) {
      const r = await app.request(RUTAS_API.catalogo, opciones);
      expect(r.headers.has("access-control-allow-origin")).toBe(false);
      expect(r.headers.get("vary")).toContain("Origin");
    }
  });
});

describe("POST /v1/rutinas", () => {
  it("comprueba al usuario y escribe en su nombre", async () => {
    const { app, llamadas } = preparar();
    const r = await app.request(RUTAS_API.rutinas, peticion(RUTINA));
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ ok: true });
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(llamadas.map((l) => `${l.metodo} ${l.ruta}`)).toEqual([
      "GET /auth/v1/user",
      "POST /rest/v1/perfiles",
      "POST /rest/v1/rutinas_guardadas",
    ]);
    expect(llamadas.every((l) => l.autorizacion === `Bearer ${TOKEN}`)).toBe(true);
    expect(llamadas[1]?.cuerpo).toMatchObject({ id: "usuario-1", perfil: RUTINA.perfil });
    expect(llamadas[2]?.cuerpo).toEqual({ nombre: "Invierno", perfil: RUTINA.perfil, productos: RUTINA.pasos, total_euros: 12.5 });
  });

  it.each(CAMPOS_SALUD)("rechaza %s, esté donde esté, y no llega nada a Supabase", async (campo) => {
    const { app, llamadas } = preparar();
    for (const cuerpo of [
      { ...RUTINA, perfil: { ...RUTINA.perfil, [campo]: true } },
      { ...RUTINA, perfil: { ...RUTINA.perfil, [campo]: false } },
      { ...RUTINA, [campo]: true },
      { ...RUTINA, pasos: [{ ...RUTINA.pasos[0], [campo]: true }] },
    ]) {
      await esperarError(await app.request(RUTAS_API.rutinas, peticion(cuerpo)), 400);
    }
    expect(llamadas).toEqual([]);
    expect(registro.join()).not.toContain(campo);
  });

  it("rechaza lo que no es una rutina", async () => {
    const { app, llamadas } = preparar();
    for (const cuerpo of ["", "{mal", "null", "[]"]) {
      await esperarError(await app.request(RUTAS_API.rutinas, peticion(cuerpo)), 400);
    }
    expect(llamadas).toEqual([]);
  });

  it("sin token responde 401", async () => {
    const { app, llamadas } = preparar();
    for (const cabeceras of [{}, { Authorization: "Bearer " }, { Authorization: `Basic ${TOKEN}` }]) {
      await esperarError(await app.request(RUTAS_API.rutinas, peticion(RUTINA, cabeceras as Record<string, string>)), 401);
    }
    expect(llamadas).toEqual([]);
  });

  it("rechaza un cuerpo demasiado grande", async () => {
    const { app, llamadas } = preparar();
    await esperarError(await app.request(RUTAS_API.rutinas, peticion({ ...RUTINA, nombre: "a".repeat(21_000) })), 413);
    expect(llamadas).toEqual([]);
  });

  it("con un token que Supabase no acepta responde 401 y no escribe", async () => {
    const { app, llamadas } = preparar(() => Response.json({ code: "bad_jwt", message: "invalid JWT" }, { status: 403 }));
    await esperarError(await app.request(RUTAS_API.rutinas, peticion(RUTINA)), 401);
    expect(llamadas).toHaveLength(1);
  });

  it("responde 503 si Supabase no está configurado o no responde", async () => {
    const sinSupabase = crearApp({
      origenesWeb: [WEB],
      obtenerCatalogo: async () => ({ productos: PRODUCTOS, origen: "archivo" }),
      clienteDeUsuario: null,
    });
    await esperarError(await sinSupabase.request(RUTAS_API.rutinas, peticion(RUTINA)), 503);
    const caido = preparar(() => Promise.reject(new TypeError("fetch failed")));
    await esperarError(await caido.app.request(RUTAS_API.rutinas, peticion(RUTINA)), 503);
    expect(caido.llamadas).toHaveLength(1);
  });

  it("si falla la escritura responde 500 y no registra datos de la petición", async () => {
    const { app } = preparar((ruta) =>
      ruta === "/auth/v1/user"
        ? respuestaNormal(ruta)
        : Response.json({ code: "23514", message: "persona@ejemplo.es", details: "Failing row contains (mixta)" }, { status: 400 }),
    );
    const r = await app.request(RUTAS_API.rutinas, peticion(RUTINA));
    expect(await r.clone().text()).not.toContain("23514");
    await esperarError(r, 500);
    expect(registro.join()).toContain("23514");
    for (const privado of [TOKEN, "persona@ejemplo.es", "mixta"]) expect(registro.join()).not.toContain(privado);
  });
});
