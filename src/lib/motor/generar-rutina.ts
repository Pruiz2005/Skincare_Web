import { PRODUCTOS } from "@/data/productos";
import type { Perfil } from "@/lib/dominio/perfil";
import type { Producto } from "@/lib/dominio/producto";
import type { Regla } from "@/lib/dominio/regla";
import type { Rutina } from "@/lib/dominio/rutina";
import { aplicarReglas } from "./aplicar-reglas";
import { REGLAS } from "./reglas";
import { seleccionarProductos } from "./seleccionar-productos";

/**
 * Punto de entrada del motor: perfil → rutina con productos.
 * Es una función pura (sin React ni estado), así se puede probar y, más
 * adelante, ejecutar en el servidor o con datos de Supabase.
 */
export function generarRutina(
  perfil: Perfil,
  opciones: { reglas?: readonly Regla[]; productos?: readonly Producto[] } = {},
): Rutina {
  const reglas = opciones.reglas ?? REGLAS;
  const productos = opciones.productos ?? PRODUCTOS;

  const r = aplicarReglas(perfil, reglas);
  const seleccion = seleccionarProductos(
    r.pasos,
    productos,
    { tipoPiel: perfil.tipoPiel, ingredientesExcluidos: r.ingredientesExcluidos, requisitos: r.requisitos },
    perfil.presupuestoMaximo,
  );

  const avisos = [...r.avisos];
  if (seleccion.excedePresupuesto) {
    avisos.push({
      nivel: "importante",
      regla: "presupuesto",
      mensaje: `Con ${perfil.presupuestoMaximo} € no llega para los pasos básicos (limpiar, hidratar y protector solar). Te mostramos la opción más económica posible.`,
    });
  }

  return {
    pasos: seleccion.pasos,
    pospuestos: [
      ...r.pospuestos.map((paso) => ({ paso, motivo: "introduccion-gradual" as const })),
      ...seleccion.fueraDePresupuesto.map((paso) => ({ paso, motivo: "presupuesto" as const })),
    ],
    avisos,
    coste: {
      total: seleccion.total,
      presupuesto: perfil.presupuestoMaximo,
      excedePresupuesto: seleccion.excedePresupuesto,
    },
    reglasAplicadas: r.reglasAplicadas,
  };
}
