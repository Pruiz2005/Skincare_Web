import { describe, expect, it } from "vitest";
import { CAMPOS_SALUD, quitarDatosDeSalud, type Perfil } from "./perfil.ts";

const PERFIL: Perfil = {
  edad: "35-44",
  tipoPiel: "seca",
  problemas: ["manchas"],
  objetivos: ["luminosidad"],
  embarazoOLactancia: true,
  isotretinoinaOral: true,
  usaMaquillaje: true,
  experienciaActivos: "ninguna",
  presupuestoMaximo: null,
};

describe("quitarDatosDeSalud", () => {
  it("quita embarazo/lactancia e isotretinoína", () => {
    const limpio = quitarDatosDeSalud(PERFIL);
    for (const campo of CAMPOS_SALUD) expect(limpio).not.toHaveProperty(campo);
  });

  it("conserva todos los demás campos del perfil", () => {
    const esperadas = Object.keys(PERFIL).filter((k) => !(CAMPOS_SALUD as readonly string[]).includes(k));
    expect(Object.keys(quitarDatosDeSalud(PERFIL)).sort()).toEqual(esperadas.sort());
    expect(quitarDatosDeSalud(PERFIL)).toMatchObject({ edad: "35-44", tipoPiel: "seca", presupuestoMaximo: null });
  });
});
