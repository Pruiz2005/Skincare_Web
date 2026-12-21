import { describe, expect, it } from "vitest";
import { validarPerfil } from "./perfil-guardado";

const VALIDO = {
  edad: "25-34",
  tipoPiel: "mixta",
  problemas: ["acne"],
  objetivos: [],
  embarazoOLactancia: false,
  isotretinoinaOral: false,
  usaMaquillaje: true,
  experienciaActivos: "algo",
  presupuestoMaximo: 50,
};

describe("validarPerfil", () => {
  it("acepta un perfil válido", () => {
    expect(validarPerfil(VALIDO)).toEqual(VALIDO);
  });

  it("acepta presupuesto sin límite (null)", () => {
    expect(validarPerfil({ ...VALIDO, presupuestoMaximo: null })?.presupuestoMaximo).toBeNull();
  });

  it.each([
    ["edad desconocida", { edad: "30" }],
    ["problema desconocido", { problemas: ["acne", "celulitis"] }],
    ["booleano como texto", { embarazoOLactancia: "no" }],
    ["presupuesto negativo", { presupuestoMaximo: -5 }],
  ])("rechaza %s", (_caso, cambio) => {
    expect(validarPerfil({ ...VALIDO, ...cambio })).toBeNull();
  });

  it("rechaza datos que no son un objeto", () => {
    expect(validarPerfil(null)).toBeNull();
    expect(validarPerfil("perfil")).toBeNull();
  });
});
