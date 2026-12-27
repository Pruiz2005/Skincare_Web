import { describe, expect, it } from "vitest";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";
import { ILUSTRACIONES } from "../apps/web/src/data/ilustraciones";

describe("ilustraciones de envases", () => {
  it.each(Object.keys(ILUSTRACIONES))("%s: es un producto del catálogo sin foto con licencia", (id) => {
    const producto = PRODUCTOS.find((p) => p.id === id);
    expect(producto).toBeDefined();
    expect(producto?.imagen).toBeNull();
  });

  it("todos los productos sin foto tienen dibujo", () => {
    expect(PRODUCTOS.filter((p) => !p.imagen && !ILUSTRACIONES[p.id]).map((p) => p.id)).toEqual([]);
  });
});
