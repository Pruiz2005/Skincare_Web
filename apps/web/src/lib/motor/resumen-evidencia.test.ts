import { describe, expect, it } from "vitest";
import { ESTUDIOS } from "@/data/evidencia";
import type { Estudio } from "@/lib/dominio/evidencia";
import { resumirEvidencia, textoEvidencia } from "./resumen-evidencia";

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
    });
  });

  it("escribe una frase clara, con singulares y plurales", () => {
    expect(textoEvidencia(resumirEvidencia("acido-azelaico", ESTUDIOS_PRUEBA))).toBe(
      "Lo respaldan 4 estudios que hemos revisado: 1 guía clínica, 2 ensayos clínicos y 1 revisión.",
    );
    expect(textoEvidencia(resumirEvidencia("niacinamida", ESTUDIOS_PRUEBA))).toBe(
      "Lo respalda 1 estudio que hemos revisado: 1 ensayo clínico.",
    );
  });

  it("no dice nada si no hay estudios revisados", () => {
    expect(textoEvidencia(resumirEvidencia("glicerina", ESTUDIOS_PRUEBA))).toBeNull();
  });

  it("funciona con los estudios reales exportados", () => {
    const azelaico = resumirEvidencia("acido-azelaico", ESTUDIOS);
    expect(azelaico.total).toBeGreaterThan(0);
    expect(textoEvidencia(azelaico)).toMatch(/^Lo respalda/);
  });
});
