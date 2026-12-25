import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PRODUCTOS } from "./productos";
import { RECORTES } from "./recortes";

describe("fotos recortadas", () => {
  it.each(Object.entries(RECORTES))("%s: es un producto con foto con licencia y el archivo existe", (id, recorte) => {
    // La autoría y la licencia que se citan son las de la foto original.
    expect(PRODUCTOS.find((p) => p.id === id)?.imagen?.licencia).toBe("CC BY-SA 3.0");
    expect(existsSync(new URL(`../../public${recorte.src}`, import.meta.url))).toBe(true);
  });
});
