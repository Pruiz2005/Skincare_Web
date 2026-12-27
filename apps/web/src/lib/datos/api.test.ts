import { CAMPOS_SALUD, leerRutinaNueva, type Perfil, type Producto, RUTAS_API } from "@skincare/contrato";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  guardarRutina,
  pedirCatalogo,
  pedirEvidencia,
  pedirOpiniones,
  pedirResumen,
  SESION_CADUCADA,
  validarUrlApi,
} from "./api";

const API = "https://api.ejemplo.test";
const PRODUCTO: Producto = {
  id: "marca-gel",
  marca: "Marca",
  nombre: "Gel",
  categoria: "limpiador",
  descripcion: "Un gel.",
  tiposPiel: ["mixta"],
  ingredientesClave: ["niacinamida"],
  sinFragancia: true,
  precio: { euros: 9.5, tipo: "estimado", fecha: "2026-12-21" },
  dondeComprar: ["farmacia"],
  imagen: null,
  fuenteIngredientes: { url: "https://ejemplo.test/gel", codigoBarras: null, comprobado: "2026-12-21" },
};

const fetchFalso = vi.fn<typeof fetch>();
const responder = (cuerpo: unknown, status = 200) => fetchFalso.mockResolvedValue(Response.json(cuerpo, { status }));

/** La API no contesta nunca: solo termina cuando salta el tiempo máximo (acortado). */
function noResponder() {
  const original = AbortSignal.timeout.bind(AbortSignal);
  vi.spyOn(AbortSignal, "timeout").mockImplementation(() => original(1));
  fetchFalso.mockImplementation(
    (_url, opciones) =>
      new Promise((_, rechazar) => opciones?.signal?.addEventListener("abort", () => rechazar(opciones.signal?.reason))),
  );
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", `${API}/`);
  vi.stubGlobal("fetch", fetchFalso);
});

afterEach(() => {
  fetchFalso.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("dirección de la API", () => {
  it("acepta https, y http solo en localhost, sin barra final", () => {
    expect(validarUrlApi("https://api.ejemplo.test/", false)).toBe(API);
    expect(validarUrlApi("http://localhost:4000", false)).toBe("http://localhost:4000");
    expect(() => validarUrlApi("http://api.ejemplo.test", true)).toThrow("https://");
    expect(() => validarUrlApi("ftp://localhost", true)).toThrow("https://");
  });

  it("si falta, solo hay valor por defecto en desarrollo", () => {
    expect(validarUrlApi(undefined, true)).toBe("http://localhost:4000");
    expect(() => validarUrlApi(undefined, false)).toThrow("Falta NEXT_PUBLIC_API_URL");
    expect(() => validarUrlApi(" ", false)).toThrow("Falta NEXT_PUBLIC_API_URL");
  });

  it("si no es una dirección, lo dice", () => {
    expect(() => validarUrlApi("api.ejemplo.test", false)).toThrow("no es una dirección válida");
  });
});

describe("leer datos", () => {
  const catalogo = { productos: [PRODUCTO], origen: "supabase" };
  const evidencia = { niacinamida: { total: 1, porTipo: [{ tipo: "guia", cantidad: 1 }], limites: [] } };
  const opiniones = {
    fuente: { nombre: "Reseñas", autoria: "Alguien", url: "https://ejemplo.test", licencia: "CC BY 4.0", tienda: "Tienda" },
    productos: { "marca-gel": [{ texto: "Me gusta", sobre: null, tipoPiel: "seca", anio: 2020 }] },
  };

  it.each([
    [RUTAS_API.catalogo, pedirCatalogo, catalogo],
    [RUTAS_API.evidencia, pedirEvidencia, evidencia],
    [RUTAS_API.opiniones, pedirOpiniones, opiniones],
    [RUTAS_API.resumen, pedirResumen, { productos: 1, estudios: 2 }],
  ])("%s: devuelve la respuesta validada", async (ruta, pedir, datos) => {
    responder(datos);
    await expect(pedir()).resolves.toEqual(datos);
    expect(fetchFalso.mock.calls[0]?.[0]).toBe(API + ruta);
  });

  it("explica un 500, con el mensaje de la API si lo hay", async () => {
    responder({ error: "Base de datos en pausa" }, 500);
    await expect(pedirCatalogo()).rejects.toThrow(`(${API}/v1/catalogo): ha respondido 500, «Base de datos en pausa».`);
    fetchFalso.mockResolvedValue(new Response("<html>", { status: 502 }));
    await expect(pedirCatalogo()).rejects.toThrow("ha respondido 502.");
  });

  it("rechaza un JSON roto", async () => {
    fetchFalso.mockResolvedValue(new Response('{"productos": ['));
    await expect(pedirCatalogo()).rejects.toThrow("no es JSON");
  });

  it("rechaza una respuesta que no cumple el contrato", async () => {
    responder({ productos: [{ ...PRODUCTO, categoria: "perfume" }], origen: "supabase" });
    await expect(pedirCatalogo()).rejects.toThrow("no cumple el contrato");
  });

  it("explica que no hay conexión o que se ha agotado el tiempo", async () => {
    fetchFalso.mockRejectedValue(new TypeError("fetch failed"));
    await expect(pedirCatalogo()).rejects.toThrow("no se pudo conectar");
    noResponder();
    await expect(pedirCatalogo()).rejects.toThrow("no ha respondido en 10 segundos");
  });
});

describe("guardar la rutina", () => {
  const PERFIL: Perfil = {
    edad: "25-34",
    tipoPiel: "mixta",
    problemas: ["acne"],
    objetivos: [],
    // A true a propósito: así el test falla si algún dato de salud sale del navegador.
    embarazoOLactancia: true,
    isotretinoinaOral: true,
    usaMaquillaje: false,
    experienciaActivos: "algo",
    presupuestoMaximo: 50,
  };
  const RUTINA = {
    perfil: PERFIL,
    pasos: [
      { paso: "limpiador", productoId: "marca-gel" },
      { paso: "serum", productoId: null },
    ],
    totalEuros: 33.499999,
  };

  it("envía un cuerpo que cumple el contrato, sin ningún dato de salud", async () => {
    responder({}, 201);
    await guardarRutina("token-1", RUTINA);
    const [url, opciones] = fetchFalso.mock.calls[0] ?? [];
    expect(url).toBe(API + RUTAS_API.rutinas);
    expect(opciones?.method).toBe("POST");
    expect(new Headers(opciones?.headers).get("Authorization")).toBe("Bearer token-1");

    const enviado = String(opciones?.body);
    for (const campo of CAMPOS_SALUD) expect(enviado, campo).not.toContain(campo);
    const cuerpo: unknown = JSON.parse(enviado);
    expect(leerRutinaNueva(cuerpo)).toEqual(cuerpo);
    expect(cuerpo).toMatchObject({ pasos: RUTINA.pasos, totalEuros: 33.5 });
  });

  it("si la API no acepta la sesión, pide volver a entrar", async () => {
    responder({ error: "Token no válido" }, 401);
    await expect(guardarRutina("t", RUTINA)).rejects.toThrow(SESION_CADUCADA);
  });

  it("enseña el error de la API o, si no lo hay, uno genérico", async () => {
    responder({ error: "Demasiadas peticiones" }, 429);
    await expect(guardarRutina("t", RUTINA)).rejects.toThrow("No se pudo guardar la rutina: Demasiadas peticiones");
    fetchFalso.mockResolvedValue(new Response("<html>", { status: 502 }));
    await expect(guardarRutina("t", RUTINA)).rejects.toThrow("el servidor ha fallado");
  });

  it("distingue la falta de conexión del tiempo agotado", async () => {
    fetchFalso.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(guardarRutina("t", RUTINA)).rejects.toThrow("no hay conexión");
    noResponder();
    await expect(guardarRutina("t", RUTINA)).rejects.toThrow("tardando demasiado");
  });
});
