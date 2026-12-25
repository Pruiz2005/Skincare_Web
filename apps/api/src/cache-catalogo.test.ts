import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearCatalogo } from "./cache-catalogo.ts";
import type { Catalogo } from "./catalogo.ts";
import { PRODUCTOS } from "./datos/productos.ts";

const MINUTO = 60_000;
const LLENO: Catalogo = { productos: [PRODUCTOS[0]!], descartados: [] };

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => void vi.restoreAllMocks());

describe("crearCatalogo", () => {
  it("guarda el catálogo de Supabase una hora", async () => {
    let hora = 0;
    const leer = vi.fn(async () => LLENO);
    const obtener = crearCatalogo(leer, () => hora);
    expect(await obtener()).toEqual({ productos: LLENO.productos, origen: "supabase" });
    hora = 59 * MINUTO;
    await obtener();
    expect(leer).toHaveBeenCalledTimes(1);
    hora = 60 * MINUTO;
    await obtener();
    expect(leer).toHaveBeenCalledTimes(2);
  });

  it("las peticiones simultáneas comparten una sola lectura", async () => {
    const leer = vi.fn(async () => LLENO);
    const obtener = crearCatalogo(leer);
    const respuestas = await Promise.all([obtener(), obtener(), obtener()]);
    expect(leer).toHaveBeenCalledTimes(1);
    expect(respuestas.every((r) => r.origen === "supabase")).toBe(true);
  });

  it.each<[string, () => Promise<Catalogo>]>([
    ["falla", async () => Promise.reject(new Error("sin conexión"))],
    ["está vacío", async () => ({ productos: [], descartados: [] })],
  ])("si Supabase %s usa el archivo y reintenta a los cinco minutos", async (_caso, primera) => {
    let hora = 0;
    const leer = vi.fn(async () => LLENO).mockImplementationOnce(primera);
    const obtener = crearCatalogo(leer, () => hora);
    expect(await obtener()).toEqual({ productos: PRODUCTOS, origen: "archivo" });
    hora = 5 * MINUTO - 1;
    expect((await obtener()).origen).toBe("archivo");
    expect(leer).toHaveBeenCalledTimes(1);
    hora = 5 * MINUTO;
    expect((await obtener()).origen).toBe("supabase");
  });

  it("sin Supabase configurado usa el archivo", async () => {
    expect((await crearCatalogo(null)()).origen).toBe("archivo");
  });
});
