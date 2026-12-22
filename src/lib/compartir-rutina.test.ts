import { describe, expect, it } from "vitest";
import { PRODUCTOS } from "@/data/productos";
import type { Perfil } from "@/lib/dominio/perfil";
import { pasosDelMomento, type Momento } from "@/lib/dominio/rutina";
import { generarRutina } from "@/lib/motor/generar-rutina";
import { codificarRutina } from "./enlace-rutina";
import { enlaceCorreo, enlaceWhatsApp, textoRutina } from "./compartir-rutina";

const WEB = "https://ejemplo.test/";
const PERFIL: Perfil = {
  edad: "35-44",
  tipoPiel: "grasa",
  problemas: ["acne", "manchas", "arrugas", "poros", "textura"],
  objetivos: ["luminosidad"],
  embarazoOLactancia: false,
  isotretinoinaOral: false,
  usaMaquillaje: true,
  experienciaActivos: "avanzada",
  presupuestoMaximo: null,
};

function texto(perfil: Perfil): string {
  const rutina = generarRutina(perfil, PRODUCTOS);
  const de = (m: Momento) =>
    pasosDelMomento(rutina, m).map(({ paso, recomendado: r }) => ({
      titulo: paso.titulo,
      producto: r && `${r.producto.marca} ${r.producto.nombre}`,
      productoId: r?.producto.id ?? null,
      frecuencia: paso.frecuencia,
    }));
  return textoRutina({ manana: de("manana"), noche: de("noche") }, WEB);
}

describe("compartir la rutina", () => {
  it("lista los pasos en orden, con el producto y la frecuencia si no es diaria", () => {
    const t = textoRutina(
      {
        manana: [{ titulo: "Limpiador", producto: "Marca Gel", productoId: "marca-gel", frecuencia: { tipo: "diaria" } }],
        noche: [
          { titulo: "Retinol", producto: "Marca Sérum", productoId: "marca-serum", frecuencia: { tipo: "semanal", veces: 2 } },
          { titulo: "Crema", producto: null, productoId: null, frecuencia: { tipo: "diaria" } },
        ],
      },
      WEB,
    );
    expect(t).toContain("☀️ MAÑANA\n1. Limpiador: Marca Gel\n");
    expect(t).toContain("🌙 NOCHE\n1. Retinol: Marca Sérum (2 veces por semana)\n2. Crema\n");
    expect(t).toContain(`${WEB}r/${codificarRutina({ manana: ["marca-gel"], noche: ["marca-serum"] })}`);
  });

  it.each([
    ["sin datos de salud", {}],
    ["embarazo o lactancia", { embarazoOLactancia: true }],
    ["isotretinoína", { isotretinoinaOral: true }],
  ])("no revela el perfil (%s)", (_, cambios) => {
    expect(texto({ ...PERFIL, ...cambios })).not.toMatch(/embaraz|lactancia|isotretino|medicaci|35-44|piel grasa|acné/i);
  });

  it("los enlaces conservan el mensaje entero y caben en un correo", () => {
    const t = texto(PERFIL);
    expect(new URL(enlaceWhatsApp(t)).searchParams.get("text")).toBe(t);
    const correo = enlaceCorreo(t);
    expect(decodeURIComponent(correo.split("&body=")[1] ?? "")).toBe(t.replaceAll("\n", "\r\n"));
    // Windows corta los enlaces de correo a partir de unos 2.000 caracteres.
    expect(correo.length).toBeLessThan(2000);
  });
});
