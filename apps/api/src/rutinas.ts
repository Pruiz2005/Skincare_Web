import type { SupabaseClient } from "@supabase/supabase-js";
import type { RutinaNueva } from "@skincare/contrato";

/** Fila de `rutinas_guardadas` tal como se envía (el usuario lo pone la base de datos). */
export function filaRutina(r: RutinaNueva) {
  return {
    nombre: r.nombre?.trim() || "Mi rutina",
    perfil: r.perfil,
    productos: r.pasos.map(({ paso, productoId }) => ({ paso, productoId })),
    total_euros: Math.round(r.totalEuros * 100) / 100,
  };
}

/**
 * Guarda el perfil del usuario (sustituye al anterior) y añade la rutina a su lista.
 * La rutina ya viene validada por el contrato, sin datos de salud. El cliente lleva el
 * token del usuario: la seguridad por filas impide escribir en nombre de otra persona.
 *
 * Los errores llevan solo el código de Postgres: el mensaje podría incluir datos de la fila.
 */
export async function guardarRutina(cliente: SupabaseClient, usuarioId: string, r: RutinaNueva): Promise<void> {
  const perfil = await cliente
    .from("perfiles")
    .upsert({ id: usuarioId, perfil: r.perfil, actualizado: new Date().toISOString() });
  if (perfil.error) throw new Error(`No se pudo guardar el perfil (código ${perfil.error.code || "desconocido"})`);

  const rutina = await cliente.from("rutinas_guardadas").insert(filaRutina(r));
  if (rutina.error) throw new Error(`No se pudo guardar la rutina (código ${rutina.error.code || "desconocido"})`);
}
