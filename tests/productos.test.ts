import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATEGORIAS_PASO } from "@skincare/contrato";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";

/** Listas de ingredientes copiadas de la web oficial de cada marca (ver docs/decisiones.md). */
const FICHAS_WEB: unknown = JSON.parse(
  readFileSync(new URL("../scripts/catalogo/fichas-web.json", import.meta.url), "utf8"),
);
const URL_OBF = /^https:\/\/world\.openbeautyfacts\.org\/product\/(\d+)$/;

function urlFichaWeb(id: string): unknown {
  if (typeof FICHAS_WEB !== "object" || FICHAS_WEB === null) return undefined;
  const ficha: unknown = Reflect.get(FICHAS_WEB, id);
  return typeof ficha === "object" && ficha !== null ? Reflect.get(ficha, "url") : undefined;
}

describe("catálogo de productos", () => {
  it("ids y códigos de barras únicos", () => {
    expect(new Set(PRODUCTOS.map((p) => p.id)).size).toBe(PRODUCTOS.length);
    const codigos = PRODUCTOS.flatMap((p) => p.fuenteIngredientes.codigoBarras ?? []);
    expect(new Set(codigos).size).toBe(codigos.length);
  });

  it("los ingredientes vienen de Open Beauty Facts o de la web oficial guardada", () => {
    for (const p of PRODUCTOS) {
      const { url, codigoBarras } = p.fuenteIngredientes;
      const obf = URL_OBF.exec(url);
      if (obf) {
        expect(codigoBarras, p.id).toBe(obf[1]);
      } else {
        expect(url, p.id).toBe(urlFichaWeb(p.id));
      }
    }
  });

  it("las fotos son siempre de Open Beauty Facts, nunca de la marca o de una tienda", () => {
    for (const { id, imagen } of PRODUCTOS) {
      if (!imagen) continue;
      expect(imagen.url, id).toMatch(/^https:\/\/images\.openbeautyfacts\.org\/images\/products\//);
      expect(imagen.fuenteUrl, id).toMatch(URL_OBF);
      expect(imagen.licencia, id).toBe("CC BY-SA 3.0");
    }
  });

  it("cada producto tiene fuente de ingredientes, precio positivo y al menos un tipo de piel", () => {
    for (const p of PRODUCTOS) {
      expect(p.fuenteIngredientes.url).toMatch(/^https:\/\//);
      expect(p.fuenteIngredientes.comprobado).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.precio.euros).toBeGreaterThan(0);
      expect(p.tiposPiel.length).toBeGreaterThan(0);
    }
  });

  it("todos los fotoprotectores declaran filtros solares", () => {
    for (const p of PRODUCTOS.filter((p) => p.categoria === "fotoprotector")) {
      expect(p.ingredientesClave).toContain("filtros-solares");
    }
  });

  it("hay al menos dos productos de cada categoría", () => {
    for (const categoria of CATEGORIAS_PASO) {
      expect(PRODUCTOS.filter((p) => p.categoria === categoria).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("las imágenes vienen de Open Beauty Facts y se cita la licencia", () => {
    for (const p of PRODUCTOS) {
      if (!p.imagen) continue;
      expect(p.imagen.url).toMatch(/^https:\/\/images\.openbeautyfacts\.org\//);
      expect(p.imagen.licencia).toBe("CC BY-SA 3.0");
    }
  });

  it("el SQL de carga en Supabase tiene los mismos productos y precios que este archivo", () => {
    const sql = readFileSync(new URL("../supabase/semilla/productos.sql", import.meta.url), "utf8");
    for (const p of PRODUCTOS) {
      expect(sql, p.id).toContain(`('${p.id}', ${p.precio.euros}, '${p.precio.tipo}', '${p.precio.fecha}')`);
    }
    const filasPrecio = sql.match(/^ {2}\('[a-z0-9-]+', [\d.]+, '(estimado|comprobado)', '\d{4}-\d{2}-\d{2}'\)/gm) ?? [];
    expect(filasPrecio.length).toBe(PRODUCTOS.length);
  });
});
