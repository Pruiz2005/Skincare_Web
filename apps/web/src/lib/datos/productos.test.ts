import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { PRODUCTOS } from "@/data/productos";
import { PROBLEMAS, RANGOS_EDAD, TIPOS_PIEL, type Perfil } from "@/lib/dominio/perfil";
import type { Producto } from "@/lib/dominio/producto";
import { generarRutina } from "@/lib/motor/generar-rutina";
import { catalogoDesdeFilas, leerCatalogo, precioMasReciente, productoDesdeFila } from "./productos";

/** Fila tal como la devolvería Supabase (mismo formato que el SQL de carga). */
function fila(p: Producto): Record<string, unknown> {
  return {
    id: p.id,
    marca: p.marca,
    nombre: p.nombre,
    categoria: p.categoria,
    descripcion: p.descripcion,
    tipos_piel: [...p.tiposPiel],
    ingredientes_clave: [...p.ingredientesClave],
    sin_fragancia: p.sinFragancia,
    donde_comprar: [...p.dondeComprar],
    imagen_url: p.imagen?.url ?? null,
    imagen_fuente_url: p.imagen?.fuenteUrl ?? null,
    imagen_autoria: p.imagen?.autoria ?? null,
    imagen_licencia: p.imagen?.licencia ?? null,
    fuente_ingredientes_url: p.fuenteIngredientes.url,
    codigo_barras: p.fuenteIngredientes.codigoBarras,
    ingredientes_comprobados: p.fuenteIngredientes.comprobado,
    precios: [{ euros: p.precio.euros, tipo: p.precio.tipo, fecha: p.precio.fecha }],
  };
}

const BASE = PRODUCTOS[0]!;

describe("productoDesdeFila", () => {
  it("convierte cada fila del catálogo en el mismo Producto del archivo", () => {
    for (const p of PRODUCTOS) {
      expect(productoDesdeFila(fila(p))).toEqual({ ok: true, producto: p });
    }
  });

  it("descarta filas con valores desconocidos y dice por qué", () => {
    const casos: [Record<string, unknown>, string][] = [
      [{ ...fila(BASE), categoria: "perfume" }, "categoría"],
      [{ ...fila(BASE), tipos_piel: ["seca", "rara"] }, "tipos de piel"],
      [{ ...fila(BASE), tipos_piel: [] }, "tipos de piel"],
      [{ ...fila(BASE), ingredientes_clave: ["colageno"] }, "ingrediente"],
      [{ ...fila(BASE), sin_fragancia: "si" }, "sin_fragancia"],
      [{ ...fila(BASE), donde_comprar: ["mercadillo"] }, "dónde comprar"],
      [{ ...fila(BASE), marca: "" }, "marca"],
      [{ ...fila(BASE), fuente_ingredientes_url: "" }, "fuente"],
      [{ ...fila(BASE), codigo_barras: "" }, "código de barras"],
      [{ ...fila(BASE), imagen_url: "https://x", imagen_licencia: null }, "imagen"],
      [{ ...fila(BASE), precios: [] }, "sin precio"],
      [{ ...fila(BASE), precios: [{ euros: -3, tipo: "estimado", fecha: "2026-12-21" }] }, "sin precio"],
    ];
    for (const [f, motivo] of casos) {
      const r = productoDesdeFila(f);
      expect(r.ok, motivo).toBe(false);
      if (!r.ok) {
        expect(r.id).toBe(BASE.id);
        expect(r.motivo).toContain(motivo);
      }
    }
    expect(productoDesdeFila(null)).toEqual({ ok: false, id: "?", motivo: "no es un objeto" });
  });

  it("acepta un producto sin foto", () => {
    const f = { ...fila(BASE), imagen_url: null, imagen_fuente_url: null, imagen_autoria: null, imagen_licencia: null };
    const r = productoDesdeFila(f);
    expect(r.ok && r.producto.imagen).toBeNull();
  });

  it("acepta un producto sin código de barras", () => {
    const r = productoDesdeFila({ ...fila(BASE), codigo_barras: null });
    expect(r.ok && r.producto.fuenteIngredientes.codigoBarras).toBeNull();
  });
});

describe("precioMasReciente", () => {
  it("elige la fecha más reciente y, el mismo día, el comprobado", () => {
    expect(
      precioMasReciente([
        { euros: 10, tipo: "estimado", fecha: "2026-12-21" },
        { euros: "12.50", tipo: "comprobado", fecha: "2027-01-10" },
        { euros: 11, tipo: "estimado", fecha: "2027-01-10" },
      ]),
    ).toEqual({ euros: 12.5, tipo: "comprobado", fecha: "2027-01-10" });
  });

  it("ignora precios mal formados", () => {
    expect(precioMasReciente([{ euros: 0, tipo: "estimado", fecha: "2026-12-21" }])).toBeNull();
    expect(precioMasReciente([{ euros: 5, tipo: "rebajado", fecha: "2026-12-21" }])).toBeNull();
    expect(precioMasReciente("nada")).toBeNull();
  });
});

describe("catalogoDesdeFilas", () => {
  it("separa los productos válidos de los descartados", () => {
    const c = catalogoDesdeFilas([fila(BASE), { ...fila(PRODUCTOS[1]!), precios: [] }]);
    expect(c.productos.map((p) => p.id)).toEqual([BASE.id]);
    expect(c.descartados).toEqual([{ id: PRODUCTOS[1]!.id, motivo: "sin precio" }]);
  });

  it("con el catálogo de la base de datos salen las mismas rutinas que con el archivo", () => {
    // Supabase no garantiza el orden de las filas: se prueban al revés.
    const desdeBd = catalogoDesdeFilas(PRODUCTOS.map(fila).reverse()).productos;
    for (const edad of RANGOS_EDAD) {
      for (const tipoPiel of TIPOS_PIEL) {
        for (const problema of PROBLEMAS) {
          for (const presupuestoMaximo of [null, 30, 60]) {
            const perfil: Perfil = {
              edad,
              tipoPiel,
              problemas: [problema],
              objetivos: [],
              embarazoOLactancia: false,
              isotretinoinaOral: false,
              usaMaquillaje: true,
              experienciaActivos: "algo",
              presupuestoMaximo,
            };
            expect(generarRutina(perfil, desdeBd)).toEqual(generarRutina(perfil, PRODUCTOS));
          }
        }
      }
    }
  });
});

/** Cliente falso con lo mínimo que usa `leerCatalogo`. */
function clienteFalso(respuesta: { data: unknown[] | null; error: { message: string } | null }) {
  const pedidas: string[] = [];
  const cliente = {
    from(tabla: string) {
      pedidas.push(tabla);
      return { select: async () => respuesta };
    },
  };
  return { cliente: cliente as unknown as SupabaseClient, pedidas };
}

describe("leerCatalogo", () => {
  it("lee la tabla productos y valida las filas", async () => {
    const { cliente, pedidas } = clienteFalso({ data: PRODUCTOS.map(fila), error: null });
    const c = await leerCatalogo(cliente);
    expect(pedidas).toEqual(["productos"]);
    expect(c.productos).toHaveLength(PRODUCTOS.length);
    expect(c.descartados).toEqual([]);
  });

  it("lanza un error claro si Supabase falla", async () => {
    const { cliente } = clienteFalso({ data: null, error: { message: "sin conexión" } });
    await expect(leerCatalogo(cliente)).rejects.toThrow("sin conexión");
  });
});
