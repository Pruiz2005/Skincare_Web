import { describe, expect, it } from "vitest";
import { OPINIONES } from "@/data/opiniones";
import { PRODUCTOS } from "@/data/productos";
import type { Opinion } from "@/lib/dominio/opiniones";
import { elegirOpinion, ingredienteEnFrase } from "./elegir-opinion";

const opinion = (texto: string, tipoPiel: Opinion["tipoPiel"]): Opinion => ({ texto, tipoPiel, sobre: null, anio: 2020 });

describe("elegirOpinion", () => {
  const lista = [opinion("a", "seca"), opinion("b", "grasa")];

  it("prefiere la de alguien con el mismo tipo de piel", () => {
    expect(elegirOpinion(lista, "grasa")?.texto).toBe("b");
  });

  it("si no la hay, da la primera", () => {
    expect(elegirOpinion(lista, "mixta")?.texto).toBe("a");
    expect(elegirOpinion(lista, "sensible")?.texto).toBe("a");
  });

  it("sin opiniones, nada", () => {
    expect(elegirOpinion(undefined, "seca")).toBeNull();
    expect(elegirOpinion([], "seca")).toBeNull();
  });
});

it("ingredienteEnFrase quita la aclaración y la mayúscula inicial", () => {
  expect(ingredienteEnFrase("Niacinamida (vitamina B3)")).toBe("niacinamida");
  expect(ingredienteEnFrase("Vitamina C")).toBe("vitamina C");
});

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
