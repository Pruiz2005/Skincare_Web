import { describe, expect, it } from "vitest";
import type { Opinion } from "@skincare/contrato";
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
