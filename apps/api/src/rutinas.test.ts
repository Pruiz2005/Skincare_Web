import { readFileSync } from "node:fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { CAMPOS_SALUD, type RutinaNueva } from "@skincare/contrato";
import { filaRutina, guardarRutina } from "./rutinas.ts";

const RUTINA: RutinaNueva = {
  perfil: {
    edad: "25-34",
    tipoPiel: "mixta",
    problemas: ["acne"],
    objetivos: [],
    usaMaquillaje: false,
    experienciaActivos: "algo",
    presupuestoMaximo: 50,
  },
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
      perfil: RUTINA.perfil,
      productos: RUTINA.pasos,
      total_euros: 33.5,
    });
    expect(filaRutina({ ...RUTINA, nombre: "  Invierno " }).nombre).toBe("Invierno");
  });
});

function clienteFalso(errores: Record<string, { code: string; message: string }> = {}) {
  const llamadas: { tabla: string; operacion: string; datos: unknown }[] = [];
  const cliente = {
    from(tabla: string) {
      const responder = (operacion: string) => async (datos: unknown) => {
        llamadas.push({ tabla, operacion, datos });
        return { error: errores[tabla] ?? null };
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
    expect(llamadas[0]?.datos).toMatchObject({ id: "usuario-1", perfil: RUTINA.perfil });
    expect(llamadas[1]?.datos).toEqual(filaRutina(RUTINA));
  });

  it("si falla el perfil no guarda la rutina, y el error lleva el código pero no el mensaje", async () => {
    const { cliente, llamadas } = clienteFalso({ perfiles: { code: "42501", message: "fila con datos" } });
    await expect(guardarRutina(cliente, "usuario-1", RUTINA)).rejects.toThrow(/^No se pudo guardar el perfil \(código 42501\)$/);
    expect(llamadas).toHaveLength(1);
  });

  it("avisa si falla la rutina", async () => {
    const { cliente } = clienteFalso({ rutinas_guardadas: { code: "", message: "sin conexión" } });
    await expect(guardarRutina(cliente, "usuario-1", RUTINA)).rejects.toThrow("No se pudo guardar la rutina (código desconocido)");
  });
});

describe("migración sin datos de salud", () => {
  it("la base de datos bloquea exactamente los campos de CAMPOS_SALUD", () => {
    const sql = readFileSync(
      new URL("../../../supabase/migrations/20261221140000_sin_datos_de_salud.sql", import.meta.url),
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
