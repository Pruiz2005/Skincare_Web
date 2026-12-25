import { describe, expect, it } from "vitest";
import { ESTUDIOS } from "../apps/api/src/datos/evidencia.ts";
import { REGLAS } from "@skincare/motor";

/**
 * Las referencias de las reglas deben estar en la base de evidencia (Fase 3):
 * aceptadas en la revisión y no retractadas. Si un artículo se retracta,
 * desaparece de ESTUDIOS al exportar y este test falla hasta cambiar la regla.
 */
describe("referencias de las reglas", () => {
  const porPmid = new Map(ESTUDIOS.map((e) => [e.pmid, e]));
  const usos = REGLAS.flatMap((regla) => regla.referencias.map((ref) => ({ regla, ref })));

  it("hay referencias que comprobar", () => {
    expect(usos.length).toBeGreaterThanOrEqual(15);
  });

  it.each(usos.map((u) => [u.regla.id, u.ref.pmid, u] as const))(
    "%s cita %s, que está aceptado, con el mismo DOI y asociado a la regla",
    (_, pmid, { regla, ref }) => {
      const estudio = porPmid.get(pmid);
      expect(estudio, `PMID ${pmid} no está aceptado en pipeline/datos/evidencia.json`).toBeDefined();
      expect(estudio?.doi ?? null).toBe(ref.doi);
      expect(estudio?.reglas, `${pmid} no aparece en ninguna búsqueda de ${regla.id}`).toContain(regla.id);
    },
  );
});
