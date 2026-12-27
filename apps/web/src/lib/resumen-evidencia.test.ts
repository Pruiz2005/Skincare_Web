import { describe, expect, it } from "vitest";
import { textoEvidencia } from "./resumen-evidencia";

describe("frase con la evidencia de un ingrediente", () => {
  it("es clara, con singulares y plurales", () => {
    expect(
      textoEvidencia({
        total: 4,
        porTipo: [
          { tipo: "guia", cantidad: 1 },
          { tipo: "ensayo-aleatorizado", cantidad: 2 },
          { tipo: "revision", cantidad: 1 },
        ],
        limites: [],
      }),
    ).toBe("Lo respaldan 4 estudios que hemos revisado: 1 guía clínica, 2 ensayos clínicos y 1 revisión.");
    expect(textoEvidencia({ total: 1, porTipo: [{ tipo: "ensayo-aleatorizado", cantidad: 1 }], limites: [] })).toBe(
      "Lo respalda 1 estudio que hemos revisado: 1 ensayo clínico.",
    );
  });

  it("no dice nada si no hay estudios revisados", () => {
    expect(textoEvidencia(undefined)).toBeNull();
    expect(textoEvidencia({ total: 0, porTipo: [], limites: [] })).toBeNull();
  });
});
