import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";
import { RECORTES } from "../apps/web/src/data/recortes";
import { codificarRutina, codigoProducto, descodificarRutina } from "../apps/web/src/lib/enlace-rutina";

const [a, b, c] = PRODUCTOS.map((p) => p.id) as [string, string, string];

describe("enlace para compartir la rutina", () => {
  it("cada producto tiene un código distinto", () => {
    expect(new Set(PRODUCTOS.map((p) => codigoProducto(p.id))).size).toBe(PRODUCTOS.length);
  });

  it("recupera los productos en el mismo orden", () => {
    const r = descodificarRutina(codificarRutina({ manana: [b, a], noche: [a, c] }), PRODUCTOS);
    expect(r?.manana.map((p) => p.id)).toEqual([b, a]);
    expect(r?.noche.map((p) => p.id)).toEqual([a, c]);
  });

  it("omite los productos que ya no están en el catálogo", () => {
    const r = descodificarRutina(codificarRutina({ manana: [a, "retirado"], noche: [] }), PRODUCTOS);
    expect(r?.manana.map((p) => p.id)).toEqual([a]);
  });

  it.each(["", "-", "abc", "abc-", "<script>-", "zzzz-zzzz", `${"0000".repeat(11)}-`])("rechaza «%s»", (texto) => {
    expect(descodificarRutina(texto, PRODUCTOS)).toBeNull();
  });

  it.each(Object.keys(RECORTES))("%s tiene su imagen para la tarjeta", (id) => {
    expect(existsSync(new URL(`../apps/web/assets/tarjeta/${id}.png`, import.meta.url))).toBe(true);
  });
});
