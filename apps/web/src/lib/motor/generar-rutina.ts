import type { Perfil } from "@/lib/dominio/perfil";
import type { Producto } from "@/lib/dominio/producto";
import type { Regla } from "@/lib/dominio/regla";
import type { Aviso, Rutina } from "@/lib/dominio/rutina";
import { aplicarReglas } from "./aplicar-reglas";
import { REGLAS } from "./reglas";
import { seleccionarProductos } from "./seleccionar-productos";

/**
 * Punto de entrada del motor: perfil → rutina con productos.
 * Es una función pura (sin React ni estado), así se puede probar y ejecutar
 * con cualquier catálogo: el de Supabase o el del archivo.
 */
export function generarRutina(
  perfil: Perfil,
  productos: readonly Producto[],
  opciones: { reglas?: readonly Regla[] } = {},
): Rutina {
  const reglas = opciones.reglas ?? REGLAS;

  const r = aplicarReglas(perfil, reglas);
  const seleccion = seleccionarProductos(
    r.pasos,
    productos,
    { tipoPiel: perfil.tipoPiel, ingredientesExcluidos: r.ingredientesExcluidos, requisitos: r.requisitos },
    perfil.presupuestoMaximo,
  );

  // Los avisos se comprueban con la rutina ya terminada, que puede tener menos pasos que cuando se crearon.
  const pasosFinales = seleccion.pasos.map((p) => p.paso);
  const avisos: Aviso[] = r.avisos
    .filter((a) => a.siRutinaFinal?.(pasosFinales) ?? true)
    .map(({ nivel, mensaje, regla }) => ({ nivel, mensaje, regla }));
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
