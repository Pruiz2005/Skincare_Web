import { describe, expect, it } from "vitest";
import { type Perfil, PROBLEMAS, type Producto, RANGOS_EDAD, TIPOS_PIEL } from "@skincare/contrato";
import { generarRutina } from "@skincare/motor";
import { catalogoDesdeFilas } from "../apps/api/src/catalogo.ts";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";

/** Fila de Supabase equivalente a un producto del archivo. */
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

describe("motor con el catálogo de la API", () => {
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
