import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { CategoriaPaso, Ingrediente, Perfil, Producto, TipoPiel } from "@skincare/contrato";
import { generarRutina, type Paso, seleccionarProductos } from "@skincare/motor";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";

function producto(
  id: string,
  categoria: CategoriaPaso,
  euros: number,
  extra: { ingredientes?: Ingrediente[]; sinFragancia?: boolean; tiposPiel?: TipoPiel[] } = {},
): Producto {
  return {
    id,
    marca: "Marca",
    nombre: id,
    categoria,
    descripcion: "",
    tiposPiel: extra.tiposPiel ?? ["seca", "normal", "mixta", "grasa", "sensible"],
    ingredientesClave: extra.ingredientes ?? [],
    sinFragancia: extra.sinFragancia ?? true,
    precio: { euros, tipo: "estimado", fecha: "2026-12-21" },
    dondeComprar: ["farmacia"],
    imagen: null,
    fuenteIngredientes: { url: "", codigoBarras: id, comprobado: "2026-12-21" },
  };
}

function paso(id: string, categoria: CategoriaPaso, prioridad: number, extra: Partial<Paso> = {}): Paso {
  return {
    id,
    categoria,
    momentos: ["manana"],
    titulo: id,
    instrucciones: "",
    ingredientesRequeridos: [],
    ingredientesPreferidos: [],
    frecuencia: { tipo: "diaria" },
    esencial: false,
    prioridad,
    reglas: [],
    ...extra,
  };
}

const CTX = { tipoPiel: "normal" as const, ingredientesExcluidos: [], requisitos: [] };

describe("seleccionarProductos", () => {
  it("prefiere el producto con más ingredientes buscados y, a igualdad, el más barato", () => {
    const pasos = [paso("hidratante", "hidratante", 1, { ingredientesPreferidos: ["ceramidas"] })];
    const productos = [
      producto("barata", "hidratante", 5),
      producto("ceramidas-cara", "hidratante", 20, { ingredientes: ["ceramidas"] }),
      producto("ceramidas-barata", "hidratante", 12, { ingredientes: ["ceramidas"] }),
    ];
    const r = seleccionarProductos(pasos, productos, CTX, null);
    expect(r.pasos[0]?.recomendado?.producto.id).toBe("ceramidas-barata");
  });

  it("nunca recomienda productos con ingredientes excluidos", () => {
    const pasos = [paso("serum", "serum", 1)];
    const productos = [producto("retinol", "serum", 5, { ingredientes: ["retinoide"] }), producto("ok", "serum", 30)];
    const r = seleccionarProductos(pasos, productos, { ...CTX, ingredientesExcluidos: ["retinoide"] }, null);
    expect(r.pasos[0]?.recomendado?.producto.id).toBe("ok");
    expect(r.pasos[0]?.alternativas).toHaveLength(0);
  });

  it("respeta el requisito sin fragancia", () => {
    const pasos = [paso("hidratante", "hidratante", 1)];
    const productos = [
      producto("perfumada", "hidratante", 5, { sinFragancia: false }),
      producto("sin-perfume", "hidratante", 15),
    ];
    const ctx = { ...CTX, requisitos: [{ requisito: "sin-fragancia" as const, categorias: "todas" as const, regla: "R07" }] };
    expect(seleccionarProductos(pasos, productos, ctx, null).pasos[0]?.recomendado?.producto.id).toBe("sin-perfume");
  });

  it("con presupuesto, el paso más importante se lleva el mejor producto que deje dinero para el resto", () => {
    const pasos = [
      paso("solar", "fotoprotector", 1, { esencial: true, ingredientesPreferidos: ["despigmentante"] }),
      paso("crema", "hidratante", 2, { esencial: true }),
    ];
    const productos = [
      producto("solar-top", "fotoprotector", 30, { ingredientes: ["despigmentante"] }),
      producto("solar-basico", "fotoprotector", 6),
      producto("crema-barata", "hidratante", 4),
      producto("crema-cara", "hidratante", 25),
    ];
    const r = seleccionarProductos(pasos, productos, CTX, 35);
    expect(r.pasos.map((p) => p.recomendado?.producto.id)).toEqual(["solar-top", "crema-barata"]);
    expect(r.total).toBe(34);
    expect(r.excedePresupuesto).toBe(false);
  });

  it("si no llega, quita primero los pasos no esenciales de menor prioridad", () => {
    const pasos = [
      paso("solar", "fotoprotector", 1, { esencial: true }),
      paso("vitc", "serum", 8),
      paso("aha", "exfoliante", 10),
    ];
    const productos = [producto("solar", "fotoprotector", 10), producto("vitc", "serum", 10), producto("aha", "exfoliante", 10)];
    const r = seleccionarProductos(pasos, productos, CTX, 22);
    expect(r.pasos.map((p) => p.paso.id)).toEqual(["solar", "vitc"]);
    expect(r.fueraDePresupuesto.map((p) => p.id)).toEqual(["aha"]);
  });

  it("las alternativas mantienen el total dentro del presupuesto", () => {
    const pasos = [paso("solar", "fotoprotector", 1, { esencial: true }), paso("crema", "hidratante", 2, { esencial: true })];
    const productos = [
      producto("solar-6", "fotoprotector", 6),
      producto("solar-15", "fotoprotector", 15),
      producto("solar-40", "fotoprotector", 40),
      producto("crema-4", "hidratante", 4),
    ];
    const r = seleccionarProductos(pasos, productos, CTX, 20);
    const alternativasSolar = r.pasos[0]?.alternativas.map((a) => a.producto.id) ?? [];
    expect(alternativasSolar).not.toContain("solar-40");
    for (const a of r.pasos[0]?.alternativas ?? []) {
      expect(r.total - (r.pasos[0]?.recomendado?.producto.precio.euros ?? 0) + a.producto.precio.euros).toBeLessThanOrEqual(20);
    }
  });
});

describe("generarRutina con el catálogo real", () => {
  const BASE: Perfil = {
    edad: "25-34",
    tipoPiel: "normal",
    problemas: [],
    objetivos: [],
    embarazoOLactancia: false,
    isotretinoinaOral: false,
    usaMaquillaje: true,
    experienciaActivos: "avanzada",
    presupuestoMaximo: null,
  };

  const perfiles: Perfil[] = [
    BASE,
    { ...BASE, tipoPiel: "seca", problemas: ["arrugas", "deshidratacion"] },
    { ...BASE, tipoPiel: "grasa", problemas: ["acne", "poros"] },
    { ...BASE, tipoPiel: "mixta", problemas: ["manchas", "textura"], objetivos: ["luminosidad"] },
    { ...BASE, tipoPiel: "sensible", problemas: ["rojeces", "acne"] },
    { ...BASE, embarazoOLactancia: true, problemas: ["acne", "manchas", "arrugas"] },
    { ...BASE, isotretinoinaOral: true, tipoPiel: "grasa", problemas: ["acne"] },
    { ...BASE, edad: "menor-18", tipoPiel: "grasa", problemas: ["acne"] },
  ];

  it.each(perfiles.map((p, i) => [i, p] as const))("perfil %i: cada paso tiene un producto recomendado", (_i, perfil) => {
    const rutina = generarRutina(perfil, PRODUCTOS);
    for (const p of rutina.pasos) expect(p.recomendado, `paso ${p.paso.id}`).not.toBeNull();
  });

  it("el embarazo nunca recibe productos con retinoides", () => {
    const rutina = generarRutina({ ...BASE, embarazoOLactancia: true, problemas: ["arrugas", "acne"] }, PRODUCTOS);
    const todos = rutina.pasos.flatMap((p) => [p.recomendado, ...p.alternativas]).filter((o) => o !== null);
    expect(todos.some((o) => o.producto.ingredientesClave.includes("retinoide"))).toBe(false);
  });

  it("con isotretinoína no sale nada con ácidos exfoliantes en la lista de ingredientes, ni en cantidades pequeñas", () => {
    const fichas: unknown = JSON.parse(readFileSync(new URL("../scripts/catalogo/fichas-web.json", import.meta.url), "utf8"));
    for (const tipoPiel of ["seca", "normal", "mixta", "grasa", "sensible"] as const) {
      const rutina = generarRutina({ ...BASE, tipoPiel, isotretinoinaOral: true, problemas: ["acne"] }, PRODUCTOS);
      for (const o of rutina.pasos.flatMap((p) => [p.recomendado, ...p.alternativas])) {
        if (!o) continue;
        const ficha: unknown = typeof fichas === "object" && fichas !== null ? Reflect.get(fichas, o.producto.id) : undefined;
        expect(JSON.stringify(ficha ?? ""), o.producto.id).not.toMatch(/salicylic acid|glycolic acid|mandelic acid|retinol/i);
      }
    }
  });

  it.each([30, 40, 70, 120])("con %i € el total no supera el presupuesto", (presupuesto) => {
    const rutina = generarRutina({
      ...BASE,
      tipoPiel: "mixta",
      problemas: ["manchas", "arrugas", "acne"],
      presupuestoMaximo: presupuesto,
    }, PRODUCTOS);
    expect(rutina.coste.total).toBeLessThanOrEqual(presupuesto);
    expect(rutina.coste.excedePresupuesto).toBe(false);
  });

  it("un presupuesto imposible conserva los pasos esenciales y lo avisa", () => {
    const rutina = generarRutina({ ...BASE, presupuestoMaximo: 3 }, PRODUCTOS);
    expect(rutina.pasos.map((p) => p.paso.id)).toEqual(expect.arrayContaining(["fotoprotector", "hidratante", "limpiador"]));
    expect(rutina.coste.excedePresupuesto).toBe(true);
    expect(rutina.avisos.some((a) => a.regla === "presupuesto")).toBe(true);
  });

  it("más presupuesto nunca da menos pasos", () => {
    const perfil = { ...BASE, problemas: ["manchas", "arrugas", "textura"] as const };
    const pasos = [25, 50, 100, null].map((presupuestoMaximo) => generarRutina({ ...perfil, presupuestoMaximo }, PRODUCTOS).pasos.length);
    for (let i = 1; i < pasos.length; i++) expect(pasos[i]).toBeGreaterThanOrEqual(pasos[i - 1] ?? 0);
  });

  it("todos los productos del catálogo son alcanzables por algún paso", () => {
    // Detecta productos huérfanos (categorías o ingredientes que ninguna regla pide).
    const categoriasUsadas = new Set(
      perfiles.flatMap((p) => generarRutina(p, PRODUCTOS).pasos.map((x) => x.paso.categoria)),
    );
    for (const p of PRODUCTOS) expect(categoriasUsadas.has(p.categoria), p.id).toBe(true);
  });
});
