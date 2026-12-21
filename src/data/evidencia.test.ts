import { describe, expect, it } from "vitest";
import { INGREDIENTES } from "@/lib/dominio/ingredientes";
import { TIPOS_ESTUDIO } from "@/lib/dominio/evidencia";
import { REGLAS } from "@/lib/motor/reglas";
import { ESTUDIOS } from "./evidencia";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

describe("estudios exportados desde el pipeline de PubMed", () => {
  const reglas = new Set(REGLAS.map((r) => r.id));

  it.each(ESTUDIOS.map((e) => [e.pmid, e] as const))("%s es coherente con la app", (_, e) => {
    expect(e.pmid).toMatch(/^\d+$/);
    expect(e.cita.length).toBeGreaterThan(10);
    expect(TIPOS_ESTUDIO).toContain(e.tipo);
    expect(["alta", "moderada"]).toContain(e.nivel);
    expect(e.reglas.length).toBeGreaterThan(0);
    for (const r of e.reglas) expect(reglas.has(r), r).toBe(true);
    for (const i of e.ingredientes) expect(INGREDIENTES).toContain(i);
    expect(e.revisado).toMatch(FECHA);
    expect(e.comprobado).toMatch(FECHA);
  });

  it("no repite estudios", () => {
    expect(new Set(ESTUDIOS.map((e) => e.pmid)).size).toBe(ESTUDIOS.length);
  });
});
