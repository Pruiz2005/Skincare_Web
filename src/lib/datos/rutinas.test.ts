import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Perfil } from "@/lib/dominio/perfil";
import { filaRutina, guardarRutina } from "./rutinas";

const PERFIL: Perfil = {
  edad: "25-34",
  tipoPiel: "mixta",
  problemas: ["acne"],
  objetivos: [],
  embarazoOLactancia: false,
  isotretinoinaOral: false,
  usaMaquillaje: false,
  experienciaActivos: "algo",
  presupuestoMaximo: 50,
};

const RUTINA = {
  perfil: PERFIL,
  pasos: [
    { paso: "limpiador", productoId: "cerave-sa-limpiador" },
    { paso: "serum", productoId: null },
  ],
  totalEuros: 33.499999,
};

describe("filaRutina", () => {
  it("prepara la fila con el perfil, los productos elegidos y el total redondeado", () => {
    expect(filaRutina(RUTINA)).toEqual({
      nombre: "Mi rutina",
      perfil: PERFIL,
      productos: RUTINA.pasos,
      total_euros: 33.5,
    });
    expect(filaRutina({ ...RUTINA, nombre: "  Invierno " }).nombre).toBe("Invierno");
  });
});

function clienteFalso(errores: Record<string, string> = {}) {
  const llamadas: { tabla: string; operacion: string; datos: unknown }[] = [];
  const cliente = {
    from(tabla: string) {
      const responder = (operacion: string) => async (datos: unknown) => {
        llamadas.push({ tabla, operacion, datos });
        const mensaje = errores[tabla];
        return { error: mensaje ? { message: mensaje } : null };
      };
      return { upsert: responder("upsert"), insert: responder("insert") };
    },
  };
  return { cliente: cliente as unknown as SupabaseClient, llamadas };
}

describe("guardarRutina", () => {
  it("guarda el perfil del usuario y añade la rutina", async () => {
    const { cliente, llamadas } = clienteFalso();
    await guardarRutina(cliente, "usuario-1", RUTINA);
    expect(llamadas.map((l) => `${l.operacion} ${l.tabla}`)).toEqual(["upsert perfiles", "insert rutinas_guardadas"]);
    expect(llamadas[0]?.datos).toMatchObject({ id: "usuario-1", perfil: PERFIL });
    expect(llamadas[1]?.datos).toEqual(filaRutina(RUTINA));
  });

  it("si falla el perfil no guarda la rutina y explica el error", async () => {
    const { cliente, llamadas } = clienteFalso({ perfiles: "permiso denegado" });
    await expect(guardarRutina(cliente, "usuario-1", RUTINA)).rejects.toThrow("No se pudo guardar el perfil: permiso denegado");
    expect(llamadas).toHaveLength(1);
  });

  it("explica el error si falla la rutina", async () => {
    const { cliente } = clienteFalso({ rutinas_guardadas: "sin conexión" });
    await expect(guardarRutina(cliente, "usuario-1", RUTINA)).rejects.toThrow("No se pudo guardar la rutina: sin conexión");
  });
});
