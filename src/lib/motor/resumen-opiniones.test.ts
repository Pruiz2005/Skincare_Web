import { describe, expect, it } from "vitest";
import { OPINIONES } from "@/data/opiniones";
import { PRODUCTOS } from "@/data/productos";
import { INGREDIENTES } from "@/lib/dominio/ingredientes";
import type { CifrasOpinion } from "@/lib/dominio/opiniones";
import { textoOpinion } from "./resumen-opiniones";

const MEDIA: CifrasOpinion = { resenas: 1000, notaMedia: 4.3, recomiendan: 85, porTipoPiel: {} };

function cifras(recomiendan: number | null, extra: Partial<CifrasOpinion> = {}): CifrasOpinion {
  return { resenas: 12482, notaMedia: 4.2, recomiendan, porTipoPiel: {}, ...extra };
}

describe("textoOpinion", () => {
  it("habla del producto o de los productos con un ingrediente", () => {
    expect(textoOpinion({ tipo: "producto" }, cifras(83), MEDIA, "grasa")?.principal).toBe(
      "Lo recomienda el 83 % de 12.482 personas que lo han usado",
    );
    expect(
      textoOpinion({ tipo: "ingrediente", nombre: "Niacinamida (vitamina B3)" }, cifras(83), MEDIA, "grasa")?.principal,
    ).toBe("El 83 % de 12.482 personas que usaron productos con niacinamida los recomienda");
    expect(textoOpinion({ tipo: "ingrediente", nombre: "Vitamina C" }, cifras(83), MEDIA, "grasa")?.principal).toContain(
      "productos con vitamina C",
    );
  });

  it("compara con la media sin exagerar diferencias pequeñas", () => {
    expect(textoOpinion({ tipo: "producto" }, cifras(83), MEDIA, "seca")?.comparacion).toBe(
      "como la media de los productos de cuidado facial (85 %)",
    );
    expect(textoOpinion({ tipo: "producto" }, cifras(91), MEDIA, "seca")?.comparacion).toMatch(/^por encima/);
    expect(textoOpinion({ tipo: "producto" }, cifras(70), MEDIA, "seca")?.comparacion).toMatch(/^por debajo/);
  });

  it("da la cifra del tipo de piel del usuario solo si hay datos", () => {
    const c = cifras(83, { porTipoPiel: { grasa: { resenas: 2100, recomiendan: 80 } } });
    expect(textoOpinion({ tipo: "producto" }, c, MEDIA, "grasa")?.tuPiel).toBe("Con piel grasa: 80 % (2100 opiniones)");
    expect(textoOpinion({ tipo: "producto" }, c, MEDIA, "seca")?.tuPiel).toBeNull();
    expect(textoOpinion({ tipo: "producto" }, c, MEDIA, "sensible")?.tuPiel).toBeNull();
  });

  it("sin porcentaje no dice nada", () => {
    expect(textoOpinion({ tipo: "producto" }, cifras(null), MEDIA, "grasa")).toBeNull();
  });
});

describe("datos de opiniones", () => {
  it("solo hablan de ingredientes y productos que existen en la app", () => {
    for (const i of Object.keys(OPINIONES.ingredientes)) expect(INGREDIENTES).toContain(i);
    const ids = new Set(PRODUCTOS.map((p) => p.id));
    for (const id of Object.keys(OPINIONES.productos)) expect(ids.has(id)).toBe(true);
  });

  it("citan la fuente y su licencia", () => {
    expect(OPINIONES.fuente.licencia).toBe("CC BY 4.0");
    expect(OPINIONES.fuente.url).toMatch(/^https:\/\/www\.kaggle\.com\//);
    expect(OPINIONES.general.recomiendan).not.toBeNull();
  });
});
