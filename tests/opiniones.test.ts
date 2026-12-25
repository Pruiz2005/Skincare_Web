import { describe, expect, it } from "vitest";
import { OPINIONES } from "../apps/api/src/datos/opiniones.ts";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";

describe("opiniones de la app", () => {
  const porId = new Map(PRODUCTOS.map((p) => [p.id, p]));

  it("son de productos del catálogo y comparten el ingrediente que dicen", () => {
    for (const [id, opiniones] of Object.entries(OPINIONES.productos)) {
      const producto = porId.get(id);
      expect(producto, id).toBeDefined();
      for (const o of opiniones) if (o.sobre) expect(producto?.ingredientesClave, id).toContain(o.sobre.ingrediente);
    }
  });

  it("no se repiten y no llevan cifras de recomendación", () => {
    const textos = Object.values(OPINIONES.productos).flatMap((l) => l.map((o) => o.texto));
    expect(new Set(textos).size).toBe(textos.length);
    for (const t of textos) expect(t).not.toContain("%");
  });
});
