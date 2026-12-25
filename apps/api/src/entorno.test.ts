import { describe, expect, it } from "vitest";
import { leerEntorno } from "./entorno.ts";

const URL_BD = "https://abc.supabase.co";
const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.firma`;
const supabase = (url?: string, clave?: string) => leerEntorno({ SUPABASE_URL: url, SUPABASE_ANON_KEY: clave }).supabase;

describe("Supabase", () => {
  it("acepta una URL https y una clave pública (nueva o JWT anon)", () => {
    expect(supabase(`${URL_BD}/`, "sb_publishable_x")).toEqual({ url: URL_BD, clavePublica: "sb_publishable_x" });
    expect(supabase(URL_BD, jwt("anon"))?.clavePublica).toBe(jwt("anon"));
  });

  it("es null si falta algún valor o la URL no vale", () => {
    expect(supabase(undefined, "sb_publishable_x")).toBeNull();
    expect(supabase(URL_BD, "")).toBeNull();
    expect(supabase("no-es-una-url", "k")).toBeNull();
    expect(supabase("http://abc.supabase.co", "k")).toBeNull();
  });

  it.each(["sb_secret_123", jwt("service_role")])("rechaza una clave secreta y avisa sin enseñarla", (clave) => {
    const { supabase, avisos } = leerEntorno({ SUPABASE_URL: URL_BD, SUPABASE_ANON_KEY: clave });
    expect(supabase).toBeNull();
    expect(avisos.join()).toContain("clave secreta");
    expect(avisos.join()).not.toContain(clave);
  });
});

describe("ORIGENES_WEB y PUERTO", () => {
  it("tienen valores por defecto para trabajar en local", () => {
    expect(leerEntorno({})).toMatchObject({ origenesWeb: ["http://localhost:3000"], puerto: 4000 });
  });

  it("lee la lista separada por comas y el puerto", () => {
    expect(leerEntorno({ ORIGENES_WEB: "https://a.es/, https://b.es", PUERTO: "4321" })).toMatchObject({
      origenesWeb: ["https://a.es", "https://b.es"],
      puerto: 4321,
    });
  });

  it("ignora lo que no es válido, con aviso", () => {
    const e = leerEntorno({ ORIGENES_WEB: "*,https://*.a.es,https://a.es/ruta,http://a.es", PUERTO: "x" });
    expect(e.origenesWeb).toEqual([]);
    expect(e.puerto).toBe(4000);
    expect(e.avisos).toHaveLength(6); // Supabase, cuatro orígenes y el puerto
  });
});
