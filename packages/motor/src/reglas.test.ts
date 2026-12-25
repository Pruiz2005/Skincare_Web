import { describe, expect, it } from "vitest";
import type { Perfil } from "@skincare/contrato";
import { aplicarReglas } from "./aplicar-reglas.ts";
import { REGLAS } from "./reglas.ts";

const BASE: Perfil = {
  edad: "25-34",
  tipoPiel: "normal",
  problemas: [],
  objetivos: [],
  embarazoOLactancia: false,
  isotretinoinaOral: false,
  usaMaquillaje: false,
  experienciaActivos: "avanzada",
  presupuestoMaximo: null,
};

function generar(cambios: Partial<Perfil>) {
  return aplicarReglas({ ...BASE, ...cambios }, REGLAS);
}

function ids(r: ReturnType<typeof generar>) {
  return r.pasos.map((p) => p.id).sort();
}

describe("catálogo de reglas", () => {
  it("todas las reglas tienen id único, justificación y referencias con PMID", () => {
    const vistos = new Set<string>();
    for (const regla of REGLAS) {
      expect(vistos.has(regla.id)).toBe(false);
      vistos.add(regla.id);
      expect(regla.justificacion.length).toBeGreaterThan(40);
      for (const ref of regla.referencias) expect(ref.pmid).toMatch(/^\d+$/);
      // Las reglas que no son de consenso deben citar al menos una fuente.
      if (regla.evidencia !== "consenso") expect(regla.referencias.length).toBeGreaterThan(0);
    }
    expect(REGLAS.length).toBeGreaterThanOrEqual(20);
  });
});

describe("rutina base", () => {
  it("un perfil sin problemas recibe limpiador, hidratante y protector solar", () => {
    const r = generar({});
    expect(ids(r)).toEqual(["fotoprotector", "hidratante", "limpiador"]);
    expect(r.pasos.every((p) => p.esencial)).toBe(true);
  });

  it("el protector solar solo va por la mañana", () => {
    const r = generar({});
    expect(r.pasos.find((p) => p.id === "fotoprotector")?.momentos).toEqual(["manana"]);
  });

  it("si usa maquillaje añade desmaquillante por la noche", () => {
    expect(ids(generar({ usaMaquillaje: true }))).toContain("desmaquillante");
  });
});

describe("tipo de piel", () => {
  it("piel seca: la hidratante prefiere ceramidas", () => {
    const hidratante = generar({ tipoPiel: "seca" }).pasos.find((p) => p.id === "hidratante");
    expect(hidratante?.ingredientesPreferidos).toContain("ceramidas");
    expect(hidratante?.reglas).toEqual(["R04", "R05"]);
  });

  it("piel sensible: exige productos sin fragancia", () => {
    const r = generar({ tipoPiel: "sensible" });
    expect(r.requisitos.some((q) => q.requisito === "sin-fragancia")).toBe(true);
  });
});

describe("problemas", () => {
  it("acné: añade tratamiento antiimperfecciones y avisa de consultar si es intenso", () => {
    const r = generar({ problemas: ["acne"] });
    expect(ids(r)).toContain("tratamiento-acne");
    expect(r.avisos.some((a) => a.nivel === "importante" && a.regla === "R08")).toBe(true);
  });

  it("acné + manchas: el ácido azelaico sustituye al tratamiento general", () => {
    const r = generar({ problemas: ["acne", "manchas"] });
    expect(ids(r)).toContain("acido-azelaico");
    expect(ids(r)).not.toContain("tratamiento-acne");
  });

  it("arrugas a partir de 25: retinoide de noche empezando 2 veces por semana", () => {
    const retinoide = generar({ problemas: ["arrugas"] }).pasos.find((p) => p.id === "retinoide");
    expect(retinoide?.momentos).toEqual(["noche"]);
    expect(retinoide?.frecuencia).toEqual({ tipo: "semanal", veces: 2 });
  });

  it("no hay retinoide antiedad por debajo de 25 años", () => {
    expect(ids(generar({ edad: "18-24", objetivos: ["prevenir-envejecimiento"] }))).not.toContain("retinoide");
  });

  it("rojeces: excluye AHA y exige sin fragancia", () => {
    const r = generar({ problemas: ["rojeces", "textura"] });
    expect(ids(r)).not.toContain("exfoliante-aha");
    expect(r.ingredientesExcluidos).toContain("aha");
  });

  it("manchas: vitamina C por la mañana y protector con antimanchas preferido", () => {
    const r = generar({ problemas: ["manchas"] });
    expect(r.pasos.find((p) => p.id === "vitamina-c")?.momentos).toEqual(["manana"]);
    expect(r.pasos.find((p) => p.id === "fotoprotector")?.ingredientesPreferidos).toContain("despigmentante");
  });
});

describe("combinaciones (R17)", () => {
  it("retinoide + AHA: el AHA baja a 1 noche por semana", () => {
    const r = generar({ problemas: ["arrugas", "textura"] });
    expect(r.pasos.find((p) => p.id === "exfoliante-aha")?.frecuencia).toEqual({ tipo: "semanal", veces: 1 });
  });

  it("retinoide + azelaico: el azelaico pasa a la mañana", () => {
    const r = generar({ problemas: ["arrugas", "rojeces"] });
    expect(r.pasos.find((p) => p.id === "acido-azelaico")?.momentos).toEqual(["manana"]);
    expect(r.pasos.find((p) => p.id === "retinoide")?.momentos).toEqual(["noche"]);
  });
});

describe("seguridad", () => {
  it("embarazo: nunca hay retinoides y el acné se trata con azelaico", () => {
    const r = generar({ embarazoOLactancia: true, problemas: ["arrugas", "acne"] });
    expect(ids(r)).not.toContain("retinoide");
    expect(ids(r)).toContain("acido-azelaico");
    expect(ids(r)).not.toContain("tratamiento-acne");
    expect(r.ingredientesExcluidos).toContain("retinoide");
  });

  it("isotretinoína: solo limpieza, hidratación y protector solar", () => {
    const r = generar({
      isotretinoinaOral: true,
      problemas: ["acne", "manchas", "textura", "arrugas"],
      objetivos: ["luminosidad"],
    });
    expect(ids(r)).toEqual(["fotoprotector", "hidratante", "limpiador"]);
    expect(r.avisos.some((a) => a.regla === "R19" && a.nivel === "importante")).toBe(true);
  });

  it("menores de 18: sin retinoides ni AHA", () => {
    const r = generar({ edad: "menor-18", problemas: ["textura"], objetivos: ["prevenir-envejecimiento"] });
    expect(ids(r)).not.toContain("retinoide");
    expect(ids(r)).not.toContain("exfoliante-aha");
  });
});

describe("introducción gradual (R21)", () => {
  it("sin experiencia: un solo activo y el resto se pospone", () => {
    const r = generar({ experienciaActivos: "ninguna", problemas: ["acne", "arrugas", "textura"] });
    const activos = r.pasos.filter((p) => ["tratamiento-acne", "retinoide", "exfoliante-aha"].includes(p.id));
    expect(activos).toHaveLength(1);
    expect(activos[0]?.id).toBe("tratamiento-acne"); // el de mayor prioridad
    expect(r.pospuestos.map((p) => p.id).sort()).toEqual(["exfoliante-aha", "retinoide"]);
  });

  it("los pasos esenciales nunca se posponen", () => {
    const r = generar({ experienciaActivos: "ninguna", problemas: ["acne", "manchas", "arrugas"] });
    expect(ids(r)).toEqual(expect.arrayContaining(["fotoprotector", "hidratante", "limpiador"]));
  });
});
