import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PRODUCTOS } from "@/data/productos";
import { RECORTES } from "@/data/recortes";
import { codificarRutina, codigoProducto, descodificarRutina } from "./enlace-rutina";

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
    expect(existsSync(path.join(process.cwd(), "assets/tarjeta", `${id}.png`))).toBe(true);
  });
});
