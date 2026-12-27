import { describe, expect, it } from "vitest";
import type { Estudio } from "@skincare/contrato";
import { ESTUDIOS } from "./datos/evidencia.ts";
import { resumirEvidencia } from "./resumen-evidencia.ts";

function estudio(pmid: string, tipo: Estudio["tipo"], ingredientes: Estudio["ingredientes"]): Estudio {
  return {
    pmid,
    cita: `Cita ${pmid}`,
    doi: null,
    anio: 2020,
    tipo,
    nivel: tipo === "revision" ? "moderada" : "alta",
    reglas: ["R09"],
    ingredientes,
    limite: null,
    revisado: "2026-12-21",
    comprobado: "2026-12-21",
  };
}

const ESTUDIOS_PRUEBA = [
  estudio("1", "revision", ["acido-azelaico"]),
  estudio("2", "ensayo-aleatorizado", ["acido-azelaico", "niacinamida"]),
  estudio("3", "guia", ["acido-azelaico"]),
  estudio("4", "ensayo-aleatorizado", ["acido-azelaico"]),
];

describe("resumen de la evidencia de un ingrediente", () => {
  it("cuenta por tipo, de más fuerte a más débil", () => {
    expect(resumirEvidencia("acido-azelaico", ESTUDIOS_PRUEBA)).toEqual({
      total: 4,
      porTipo: [
        { tipo: "guia", cantidad: 1 },
        { tipo: "ensayo-aleatorizado", cantidad: 2 },
        { tipo: "revision", cantidad: 1 },
      ],
      limites: [],
    });
  });

  it("enseña los límites aparte, sin contarlos como respaldo", () => {
    const conLimite: Estudio = {
      ...estudio("5", "revision-sistematica", ["acido-azelaico"]),
      limite: { ingredientes: ["niacinamida"], texto: "Las pruebas son flojas." },
    };
    expect(resumirEvidencia("niacinamida", [conLimite])).toEqual({
      total: 0,
      porTipo: [],
      limites: [{ texto: "Las pruebas son flojas.", pmid: "5" }],
    });
    expect(resumirEvidencia("acido-azelaico", [conLimite]).limites).toEqual([]);
  });

  it("da cero si no hay estudios y funciona con los reales", () => {
    expect(resumirEvidencia("glicerina", ESTUDIOS_PRUEBA)).toEqual({ total: 0, porTipo: [], limites: [] });
    expect(resumirEvidencia("acido-azelaico", ESTUDIOS).total).toBeGreaterThan(0);
  });
});
