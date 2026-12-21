import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATEGORIAS_PASO } from "@/lib/dominio/rutina";
import { PRODUCTOS } from "./productos";

describe("catálogo de productos", () => {
  it("ids y códigos de barras únicos", () => {
    expect(new Set(PRODUCTOS.map((p) => p.id)).size).toBe(PRODUCTOS.length);
    expect(new Set(PRODUCTOS.map((p) => p.fuenteIngredientes.codigoBarras)).size).toBe(PRODUCTOS.length);
  });

  it("cada producto tiene fuente de ingredientes, precio positivo y al menos un tipo de piel", () => {
    for (const p of PRODUCTOS) {
      expect(p.fuenteIngredientes.url).toMatch(/^https:\/\/world\.openbeautyfacts\.org\/product\/\d+$/);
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
    const sql = readFileSync(new URL("../../supabase/semilla/productos.sql", import.meta.url), "utf8");
    for (const p of PRODUCTOS) {
      expect(sql, p.id).toContain(`('${p.id}', ${p.precio.euros}, '${p.precio.tipo}', '${p.precio.fecha}')`);
    }
    const filasPrecio = sql.match(/^ {2}\('[a-z0-9-]+', [\d.]+, '(estimado|comprobado)', '\d{4}-\d{2}-\d{2}'\)/gm) ?? [];
    expect(filasPrecio.length).toBe(PRODUCTOS.length);
  });
});
