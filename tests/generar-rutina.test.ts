import { describe, expect, it } from "vitest";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";
import { OBJETIVOS, type Perfil, PROBLEMAS } from "@skincare/contrato";
import { generarRutina } from "@skincare/motor";

const BASE: Perfil = {
  edad: "25-34",
  tipoPiel: "grasa",
  problemas: ["acne", "arrugas"],
  objetivos: [],
  embarazoOLactancia: false,
  isotretinoinaOral: false,
  usaMaquillaje: false,
  experienciaActivos: "avanzada",
  presupuestoMaximo: null,
};

function resumen(cambios: Partial<Perfil>) {
  const r = generarRutina({ ...BASE, ...cambios }, PRODUCTOS);
  return { ids: r.pasos.map((p) => p.paso.id), consejo: r.avisos.some((a) => a.regla === "R17") };
}

describe("consejo de repartir los tratamientos (R17)", () => {
  it("sale si la rutina lleva retinol y otro tratamiento", () => {
    const { ids, consejo } = resumen({});
    expect(ids).toEqual(expect.arrayContaining(["retinoide", "tratamiento-acne"]));
    expect(consejo).toBe(true);
  });

  it.each<[string, Partial<Perfil>]>([
    ["isotretinoína", { isotretinoinaOral: true }],
    ["embarazo", { embarazoOLactancia: true }],
    ["menores de 18", { edad: "menor-18", objetivos: ["prevenir-envejecimiento"] }],
  ])("no sale con %s, porque se quita el retinol", (_caso, cambios) => {
    const { ids, consejo } = resumen(cambios);
    expect(ids).not.toContain("retinoide");
    expect(consejo).toBe(false);
  });

  it("coincide siempre con la rutina final, también si un paso se pospone o no cabe en el presupuesto", () => {
    let conConsejo = 0;
    for (const experienciaActivos of ["ninguna", "algo", "avanzada"] as const)
      for (const presupuestoMaximo of [15, 30, 50, null])
        for (const problema of PROBLEMAS)
          for (const objetivo of OBJETIVOS) {
            const cambios = { experienciaActivos, presupuestoMaximo, problemas: ["arrugas" as const, problema], objetivos: [objetivo] };
            const { ids, consejo } = resumen(cambios);
            const otro = ["exfoliante-aha", "acido-azelaico", "tratamiento-acne"].some((id) => ids.includes(id));
            expect(consejo, JSON.stringify(cambios)).toBe(ids.includes("retinoide") && otro);
            if (consejo) conConsejo++;
          }
    expect(conConsejo).toBeGreaterThan(0);
  });
});
