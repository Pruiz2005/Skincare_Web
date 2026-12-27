import { describe, expect, it } from "vitest";
import { leerCatalogo, leerEvidencia, leerOpiniones, leerProducto, leerResumen, leerRutinaNueva } from "./api.ts";
import { CAMPOS_SALUD, quitarDatosDeSalud } from "./perfil.ts";
import type { Producto } from "./producto.ts";

const PRODUCTO: Producto = {
  id: "crema",
  marca: "Marca",
  nombre: "Crema",
  categoria: "hidratante",
  descripcion: "Hidrata.",
  tiposPiel: ["seca"],
  ingredientesClave: ["ceramidas"],
  sinFragancia: true,
  precio: { euros: 9.5, tipo: "estimado", fecha: "2026-12-21" },
  dondeComprar: ["farmacia"],
  imagen: { url: "https://a.es/f.jpg", fuenteUrl: "https://a.es", autoria: "A", licencia: "CC BY-SA 3.0" },
  fuenteIngredientes: { url: "https://a.es/c", codigoBarras: null, comprobado: "2026-12-21" },
};
const PERFIL = quitarDatosDeSalud({
  edad: "25-34",
  tipoPiel: "mixta",
  problemas: ["acne"],
  objetivos: [],
  embarazoOLactancia: true,
  isotretinoinaOral: true,
  usaMaquillaje: false,
  experienciaActivos: "algo",
  presupuestoMaximo: 50,
});
const RUTINA = { perfil: PERFIL, pasos: [{ paso: "limpiador", productoId: "crema" }, { paso: "serum", productoId: null }], totalEuros: 9.5 };

/** Como llega por la red. */
const porRed = (x: unknown): unknown => JSON.parse(JSON.stringify(x));

describe("lo que recibe la web", () => {
  it("lee un producto válido sin cambiarlo", () => {
    expect(leerProducto(porRed(PRODUCTO))).toEqual(PRODUCTO);
    expect(leerProducto(porRed({ ...PRODUCTO, imagen: null }))).toEqual({ ...PRODUCTO, imagen: null });
  });

  it.each([
    ["ingrediente desconocido", { ingredientesClave: ["ceramidas", "nuevo"] }],
    ["categoría desconocida", { categoria: "mascarilla" }],
    ["precio no válido", { precio: { ...PRODUCTO.precio, euros: 0 } }],
    ["imagen incompleta", { imagen: { url: "https://a.es/f.jpg" } }],
    ["enlace que no es https", { fuenteIngredientes: { ...PRODUCTO.fuenteIngredientes, url: "javascript:alert(1)" } }],
  ])("descarta un producto con %s", (_, cambio) => {
    const malo = { ...PRODUCTO, ...cambio };
    expect(leerProducto(porRed(malo))).toBeNull();
    expect(leerCatalogo(porRed({ productos: [malo, PRODUCTO], origen: "archivo" }))?.productos).toEqual([PRODUCTO]);
  });

  it("un catálogo vacío o mal formado no vale", () => {
    for (const x of [null, [], {}, { productos: [], origen: "archivo" }, { productos: [PRODUCTO] }]) expect(leerCatalogo(x)).toBeNull();
  });

  it("omite la evidencia cuyo desglose no cuadra", () => {
    const bien = { total: 2, porTipo: [{ tipo: "guia", cantidad: 2 }] };
    const mal = { total: 3, porTipo: [{ tipo: "guia", cantidad: 2 }, { tipo: "otro", cantidad: 1 }] };
    expect(leerEvidencia({ urea: bien, zinc: mal, desconocido: bien })).toEqual({ urea: { ...bien, limites: [] } });
  });

  it("lee los límites de la evidencia y descarta los que no llevan un PMID válido", () => {
    const limite = { texto: "Las pruebas son flojas.", pmid: "33034949" };
    const resumen = { total: 0, porTipo: [], limites: [limite, { texto: "x", pmid: "javascript:" }, { texto: 3, pmid: "1" }] };
    expect(leerEvidencia({ zinc: resumen })?.zinc?.limites).toEqual([limite]);
  });

  it("no enseña una opinión si no se sabe de qué producto habla", () => {
    const fuente = { nombre: "n", autoria: "a", url: "https://a.es", licencia: "l", tienda: "t" };
    const buena = { texto: "Bien", sobre: null, tipoPiel: "seca", anio: 2022 };
    const dudosa = { ...buena, sobre: { nombre: "Otro", ingrediente: "nuevo" } };
    expect(leerOpiniones({ fuente, productos: { crema: [dudosa, buena] } })?.productos).toEqual({ crema: [buena] });
    expect(leerOpiniones({ productos: {} })).toBeNull();
  });

  it("lee las cifras", () => {
    expect(leerResumen({ productos: 1, estudios: 2 })).toEqual({ productos: 1, estudios: 2 });
    expect(leerResumen({ productos: "1", estudios: 2 })).toBeNull();
  });
});

describe("lo que recibe la API", () => {
  it("acepta una rutina válida", () => {
    expect(leerRutinaNueva(porRed(RUTINA))).toEqual(RUTINA);
    expect(leerRutinaNueva(porRed({ ...RUTINA, nombre: "Invierno" }))?.nombre).toBe("Invierno");
  });

  it.each(CAMPOS_SALUD)("rechaza la rutina si lleva %s, donde sea y valga lo que valga", (campo) => {
    for (const valor of [true, false, null]) {
      expect(leerRutinaNueva({ ...RUTINA, [campo]: valor })).toBeNull();
      expect(leerRutinaNueva({ ...RUTINA, perfil: { ...PERFIL, [campo]: valor } })).toBeNull();
      expect(leerRutinaNueva({ ...RUTINA, pasos: [{ paso: "serum", productoId: null, [campo]: valor }] })).toBeNull();
    }
  });

  it("rechaza campos desconocidos y valores fuera de rango", () => {
    expect(leerRutinaNueva({ ...RUTINA, perfil: { ...PERFIL, alergias: [] } })).toBeNull();
    expect(leerRutinaNueva({ ...RUTINA, totalEuros: -1 })).toBeNull();
    expect(leerRutinaNueva({ ...RUTINA, nombre: "x".repeat(101) })).toBeNull();
    expect(leerRutinaNueva({ ...RUTINA, pasos: Array(31).fill(RUTINA.pasos[0]) })).toBeNull();
    expect(leerRutinaNueva("hola")).toBeNull();
  });
});
