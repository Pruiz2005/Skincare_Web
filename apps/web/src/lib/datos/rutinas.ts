import type { SupabaseClient } from "@supabase/supabase-js";
import { quitarDatosDeSalud, type Perfil } from "@/lib/dominio/perfil";

/** Un paso de la rutina con el producto que ha elegido el usuario (o ninguno). */
export interface PasoElegido {
  paso: string;
  productoId: string | null;
}

export interface RutinaParaGuardar {
  /** Perfil completo del navegador; al servidor solo llega sin datos de salud. */
  perfil: Perfil;
  pasos: readonly PasoElegido[];
  totalEuros: number;
  nombre?: string;
}

/** Fila de `rutinas_guardadas` tal como se envía (el usuario lo pone la base de datos). */
export function filaRutina(r: RutinaParaGuardar) {
  return {
    nombre: r.nombre?.trim() || "Mi rutina",
    perfil: quitarDatosDeSalud(r.perfil),
    productos: r.pasos.map(({ paso, productoId }) => ({ paso, productoId })),
    total_euros: Math.round(r.totalEuros * 100) / 100,
  };
}

/**
 * Guarda el perfil del usuario (sustituye al anterior) y añade la rutina a su
 * lista. Ninguno de los dos lleva datos de salud (embarazo, isotretinoína):
 * esos se quedan en el navegador. El usuario debe haber iniciado sesión: la
 * base de datos asigna su id y la seguridad por filas impide escribir en
 * nombre de otra persona.
 */
export async function guardarRutina(cliente: SupabaseClient, usuarioId: string, r: RutinaParaGuardar): Promise<void> {
  const perfil = await cliente
    .from("perfiles")
    .upsert({ id: usuarioId, perfil: quitarDatosDeSalud(r.perfil), actualizado: new Date().toISOString() });
  if (perfil.error) throw new Error(`No se pudo guardar el perfil: ${perfil.error.message}`);

  const rutina = await cliente.from("rutinas_guardadas").insert(filaRutina(r));
  if (rutina.error) throw new Error(`No se pudo guardar la rutina: ${rutina.error.message}`);
}
