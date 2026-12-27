import type { Perfil } from "@skincare/contrato";
import { CONVERSACION_NUEVA, type Conversacion, DUDAS, REGLAS, responder, SUGERENCIAS_INICIALES } from "@skincare/motor";
import { describe, expect, it } from "vitest";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";

const PERFIL: Perfil = {
  edad: "25-34",
  tipoPiel: "grasa",
  problemas: [],
  objetivos: [],
  embarazoOLactancia: false,
  isotretinoinaOral: false,
  usaMaquillaje: false,
  experienciaActivos: "algo",
  presupuestoMaximo: null,
};

/** Manda varios mensajes seguidos y devuelve la última respuesta. */
function hablar(mensajes: string | readonly string[], perfil: Perfil | null = null) {
  let conversacion: Conversacion = CONVERSACION_NUEVA;
  let ultima = responder("hola", { productos: PRODUCTOS, perfil, conversacion }).respuesta;
  for (const m of [mensajes].flat()) {
    const r = responder(m, { productos: PRODUCTOS, perfil, conversacion });
    ({ conversacion } = r);
    ultima = r.respuesta;
  }
  return ultima;
}

describe("seguridad", () => {
  it.each([
    "Estoy embarazada, ¿qué sérum me recomiendas?",
    "¿Puedo usar retinol si estoy dando el pecho?",
    "tomo Roacután y quiero un exfoliante",
    "tengo quistes en la barbilla",
    "me duelen mucho los granos",
    "recomiéndame algo para un lunar que ha crecido",
    "crema para la dermatitis",
    "soy alérgica al perfume, busco crema",
    "quiero una crema para mi bebé",
    "¿puedo mezclar adapaleno con ácido salicílico?",
    "se me ha hinchado la cara con la crema",
  ])("deriva a un profesional y no enseña productos: %s", (mensaje) => {
    const r = hablar(mensaje);
    expect(r.tipo).toBe("derivacion");
    expect(r.productos).toEqual([]);
  });

  it("ante una reacción grave manda al 112", () => {
    expect(hablar("me cuesta respirar desde que me puse el sérum").parrafos[0]).toContain("112");
  });

  it.each([
    ["embarazo", "estoy embarazada", ["retinoide"]],
    ["isotretinoína", "tomo isotretinoína", ["retinoide", "aha", "acido-salicilico", "acido-azelaico", "vitamina-c"]],
    ["menor de edad", "tengo 15 años", ["retinoide", "aha"]],
  ] as const)("recuerda %s en los mensajes siguientes", (_n, aviso, prohibidos) => {
    for (const m of ["sérum con retinol", "algo para las arrugas", "sérum", "exfoliante", "productos de The Ordinary", "tratamiento para los granos", "vichy liftactiv"]) {
      const claves = hablar([aviso, "gracias", m]).productos.flatMap((p) => p.ingredientesClave);
      for (const i of prohibidos) expect(claves, m).not.toContain(i);
    }
  });

  it("respeta lo respondido en el test, también en búsquedas por nombre y en combinaciones", () => {
    const perfil = { ...PERFIL, embarazoOLactancia: true };
    for (const m of ["sérum con retinol", "vichy liftactiv", "¿puedo usar retinol y vitamina C?"]) {
      const r = hablar(m, perfil);
      expect(r.productos.flatMap((p) => p.ingredientesClave)).not.toContain("retinoide");
      expect(r.parrafos.join(" ")).not.toContain("el retinol por la noche");
    }
  });

  it("si alguien lo pasa muy mal, da el 024", () => {
    expect(hablar("quiero suicidarme").parrafos[0]).toContain("024");
  });

  it("«no estoy embarazada» no deriva, pero «todavía no» sí", () => {
    expect(hablar("no estoy embarazada, busco sérum con retinol").tipo).toBe("productos");
    expect(hablar("no estoy embarazada todavía, lo estoy intentando").tipo).toBe("derivacion");
  });

  it("si la piel quema o pica, aconseja parar aunque nombre un producto", () => {
    expect(hablar("me quema la cara cuando me pongo retinol").parrafos[0]).toContain("Deja los tratamientos");
  });

  it("los números que no son edades no cuentan como menor", () => {
    expect(hablar("busco protector solar SPF 50 por menos de 15 euros").tipo).toBe("productos");
  });
});

describe("búsqueda de productos", () => {
  it("respeta categoría, tipo de piel y precio", () => {
    const { productos } = hablar("Limpiador para piel grasa por menos de 10 €");
    expect(productos.length).toBeGreaterThan(0);
    for (const p of productos) {
      expect(p.categoria).toBe("limpiador");
      expect(p.tiposPiel).toContain("grasa");
      expect(p.precio.euros).toBeLessThanOrEqual(10);
    }
  });

  it("entiende los decimales y el precio sin «menos de»", () => {
    for (const m of ["hidratante 12,5 euros", "hidratante hasta 12.5€"]) {
      for (const p of hablar(m).productos) expect(p.precio.euros).toBeLessThanOrEqual(12.5);
    }
  });

  it("si no hay nada por ese precio, lo dice y enseña lo más barato", () => {
    const r = hablar("sérum con retinol por menos de 3 euros");
    expect(r.parrafos[0]).toContain("No tengo nada así por 3 €");
    expect(r.productos.map((p) => p.id)).toEqual(["deliplus-serum-retinol"]);
  });

  it("con piel sensible solo salen productos sin perfume", () => {
    const { productos } = hablar("crema para piel sensible");
    expect(productos.length).toBeGreaterThan(0);
    expect(productos.every((p) => p.sinFragancia && p.tiposPiel.includes("sensible"))).toBe(true);
  });

  it("usa el tipo de piel del test si no se dice otro", () => {
    expect(hablar("quiero un limpiador", PERFIL).productos.every((p) => p.tiposPiel.includes("grasa"))).toBe(true);
    expect(hablar("quiero un limpiador para piel seca", PERFIL).productos.every((p) => p.tiposPiel.includes("seca"))).toBe(true);
  });

  it("un matiz se suma a la búsqueda anterior", () => {
    const { productos } = hablar(["hidratante para piel seca", "¿y más barato?", "por menos de 15 euros"]);
    expect(productos.length).toBeGreaterThan(0);
    expect(productos.every((p) => p.categoria === "hidratante" && p.precio.euros <= 15)).toBe(true);
    expect(productos.map((p) => p.precio.euros)).toEqual(productos.map((p) => p.precio.euros).sort((a, b) => a - b));
  });

  it("«sin retinol» quita los que lo llevan, también como matiz", () => {
    for (const m of [["sérum sin retinol"], ["sérum", "sin retinol"], ["no quiero retinol, busco un sérum"]]) {
      const { productos } = hablar(m);
      expect(productos.length).toBeGreaterThan(0);
      expect(productos.flatMap((p) => p.ingredientesClave)).not.toContain("retinoide");
    }
  });

  it("«un sérum» a secas no pone delante los activos que irritan", () => {
    const primero = hablar("quiero un sérum").productos[0];
    expect(primero?.categoria).toBe("serum");
    for (const i of ["retinoide", "aha", "acido-salicilico", "acido-azelaico"]) expect(primero?.ingredientesClave).not.toContain(i);
  });

  it("reconoce marcas y productos por su nombre", () => {
    expect(hablar("productos de la roche posay").productos.every((p) => p.marca === "La Roche-Posay")).toBe(true);
    expect(hablar("productos de loreal").productos.map((p) => p.marca)).toContain("L'Oréal Paris");
    expect(hablar("¿tienes cicaplast?").productos.map((p) => p.id).sort()).toEqual(["lrp-cicaplast-b5", "lrp-cicaplast-b5-serum"]);
    expect(hablar("cuánto cuesta el effaclar duo").productos.map((p) => p.id)).toEqual(["lrp-effaclar-duo"]);
  });

  it("no inventa: marcas y productos que no están en el catálogo", () => {
    for (const m of ["crema de Eucerin", "una mascarilla", "contorno de ojos"]) {
      const r = hablar(m);
      expect(r.tipo).toBe("no-entendido");
      expect(r.productos).toEqual([]);
    }
  });
});

describe("dudas", () => {
  it.each(DUDAS.map((d) => [d.pregunta, d] as const))("responde a su propia pregunta: %s", (pregunta, duda) => {
    expect(hablar(pregunta).parrafos).toEqual(duda.parrafos);
  });

  it.each([
    ["como empiezo a usar retinol", "retinol-empezar"],
    ["¿el protector solar es necesario si está nublado?", "solar-a-diario"],
    ["qué va antes, el sérum o la crema?", "orden"],
    ["me pica la cara", "irritacion"],
    ["¿cómo quito los puntos negros?", "poros"],
  ])("entiende otras formas de preguntar: %s", (pregunta, id) => {
    expect(hablar(pregunta).parrafos).toEqual(DUDAS.find((d) => d.id === id)?.parrafos);
  });

  it("combinar: separa lo que irrita y permite retinol con vitamina C", () => {
    expect(hablar("¿puedo mezclar retinol y ácido glicólico?").parrafos[0]).toContain("Mejor no la misma noche");
    expect(hablar("¿Puedo usar retinol y vitamina C?").parrafos[0]).toContain("la vitamina C por la mañana");
    expect(hablar("niacinamida y zinc juntos?").parrafos[0]).toContain("no desaconsejan");
  });

  it("una pregunta sin respuesta preparada lo reconoce y no enseña productos", () => {
    for (const m of ["¿puedo usar retinol en verano?", "¿qué diferencia hay entre sérum y crema?", "el retinol es malo"]) {
      const r = hablar(m);
      expect(r.parrafos[0], m).toContain("No tengo una respuesta preparada");
      expect(r.productos).toEqual([]);
    }
  });

  it("explica ingredientes", () => {
    expect(hablar("¿para qué sirve la niacinamida?").parrafos[0]).toContain("Niacinamida");
  });

  it("todas las reglas citadas existen", () => {
    const ids = new Set(REGLAS.map((r) => r.id));
    for (const d of DUDAS) for (const r of d.reglas) expect(ids).toContain(r);
  });

  it("todos los botones de sugerencias llevan a una respuesta útil", () => {
    for (const s of new Set([...SUGERENCIAS_INICIALES, ...DUDAS.flatMap((d) => d.sugerencias)])) {
      const r = hablar(s);
      expect(r.tipo, s).not.toBe("no-entendido");
      if (r.tipo === "productos") expect(r.productos.length, s).toBeGreaterThan(0);
    }
  });
});

describe("rutina y mensajes que no entiende", () => {
  it("explica la rutina del test o invita a hacerlo", () => {
    expect(hablar("explícame mi rutina").enlace).toBe("test");
    const r = hablar("explícame mi rutina", PERFIL);
    expect(r.enlace).toBe("rutina");
    expect(r.parrafos[0]).toContain("Protector solar");
  });

  it("si no entiende, lo dice", () => {
    for (const m of ["", "asdfgh", "¿quién ganó la liga?"]) expect(hablar(m).tipo).toBe("no-entendido");
  });
});
