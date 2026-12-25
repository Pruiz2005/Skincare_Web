import { describe, expect, it } from "vitest";
import type { Momento, Perfil } from "@skincare/contrato";
import { generarRutina, pasosDelMomento } from "@skincare/motor";
import { PRODUCTOS } from "../apps/api/src/datos/productos.ts";
import { enlaceCorreo, enlaceWhatsApp, textoRutina } from "../apps/web/src/lib/compartir-rutina";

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

describe("compartir una rutina con productos reales", () => {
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
