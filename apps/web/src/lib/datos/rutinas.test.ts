import { readFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { CAMPOS_SALUD, quitarDatosDeSalud, type Perfil } from "@/lib/dominio/perfil";
import { filaRutina, guardarRutina } from "./rutinas";

const PERFIL: Perfil = {
  edad: "25-34",
  tipoPiel: "mixta",
  problemas: ["acne"],
  objetivos: [],
  // A true a propósito: así el test falla si algún dato de salud llega al servidor.
  embarazoOLactancia: true,
  isotretinoinaOral: true,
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
      perfil: quitarDatosDeSalud(PERFIL),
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
  it("nunca envía datos de salud al servidor", async () => {
    const { cliente, llamadas } = clienteFalso();
    await guardarRutina(cliente, "usuario-1", RUTINA);
    expect(llamadas).toHaveLength(2);
    for (const { datos } of llamadas) {
      const enviado = JSON.stringify(datos);
      for (const campo of CAMPOS_SALUD) expect(enviado, campo).not.toContain(campo);
    }
  });

  it("guarda el perfil del usuario y añade la rutina", async () => {
    const { cliente, llamadas } = clienteFalso();
    await guardarRutina(cliente, "usuario-1", RUTINA);
    expect(llamadas.map((l) => `${l.operacion} ${l.tabla}`)).toEqual(["upsert perfiles", "insert rutinas_guardadas"]);
    expect(llamadas[0]?.datos).toMatchObject({ id: "usuario-1", perfil: quitarDatosDeSalud(PERFIL) });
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

describe("migración sin datos de salud", () => {
  it("la base de datos bloquea exactamente los campos de CAMPOS_SALUD", () => {
    const sql = readFileSync(
      new URL("../../../../../supabase/migrations/20261221140000_sin_datos_de_salud.sql", import.meta.url),
      "utf8",
    );
    const restricciones = [...sql.matchAll(/check \(not \(perfil \?\| array\[([^\]]+)\]\)\)/g)];
    expect(restricciones).toHaveLength(2); // perfiles y rutinas_guardadas
    for (const [, lista] of restricciones) {
      const campos = (lista ?? "").split(",").map((c) => c.trim().replace(/'/g, ""));
      expect(campos.sort()).toEqual([...CAMPOS_SALUD].sort());
    }
  });
});
