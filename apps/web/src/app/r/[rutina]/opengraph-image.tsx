import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { RECORTES } from "@/data/recortes";
import { obtenerCatalogo } from "@/lib/datos/servidor";
import type { Producto } from "@skincare/contrato";
import { descodificarRutina } from "@/lib/enlace-rutina";

export const alt = "Un neceser con los productos de la rutina";
// Lo justo para que se vea en grande en WhatsApp sin pesar demasiado.
export const size = { width: 1000, height: 525 };
export const contentType = "image/png";

const MAXIMO = 7;
const ANCHO_NECESER = 560;

const cuantos = (n: number) => (n === 1 ? "1 producto" : `${n} productos`);

async function foto(p: Producto): Promise<string | null> {
  if (!RECORTES[p.id]) return null;
  try {
    const png = await readFile(path.join(process.cwd(), "assets/tarjeta", `${p.id}.png`));
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Tarjeta que enseñan WhatsApp y otras apps al enviar el enlace: el neceser con los productos. */
export default async function Tarjeta({ params }: { params: Promise<{ rutina: string }> }) {
  // Sin API se dibuja el neceser vacío: mejor que un enlace sin imagen.
  const catalogo = await obtenerCatalogo().catch(() => null);
  const rutina = catalogo && descodificarRutina((await params).rutina, catalogo.productos);
  const unicos = [...new Map([...(rutina?.manana ?? []), ...(rutina?.noche ?? [])].map((p) => [p.id, p])).values()];
  const piezas = await Promise.all(unicos.slice(0, MAXIMO).map(async (p) => ({ p, src: await foto(p) })));
  const hueco = Math.min(130, (ANCHO_NECESER - 50) / Math.max(1, piezas.length));
  const inicio = (ANCHO_NECESER - hueco * piezas.length) / 2;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          padding: "0 36px 0 44px",
          color: "#1c1433",
          background: "linear-gradient(120deg, #ffe0ee, #ece2ff 50%, #d8f1ff)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 340 }}>
          <div style={{ display: "flex", fontSize: 24, color: "#7c3aed" }}>piel·evidencia</div>
          <div style={{ display: "flex", fontSize: 60, lineHeight: 1.05, letterSpacing: -2, marginTop: 14 }}>
            Mi rutina de skincare
          </div>
          {rutina && (
            <div style={{ display: "flex", flexDirection: "column", fontSize: 27, marginTop: 24, color: "#5b5276" }}>
              <div style={{ display: "flex" }}>{`Mañana: ${cuantos(rutina.manana.length)}`}</div>
              <div style={{ display: "flex" }}>{`Noche: ${cuantos(rutina.noche.length)}`}</div>
            </div>
          )}
          <div style={{ display: "flex", fontSize: 13, marginTop: 40, color: "#5b5276" }}>
            Fotos: Open Beauty Facts, CC BY-SA 3.0, recortadas
          </div>
        </div>

        <div style={{ display: "flex", position: "relative", width: ANCHO_NECESER, height: 470, marginLeft: 20 }}>
          <div
            style={{
              position: "absolute",
              left: 14,
              right: 14,
              top: 235,
              bottom: 10,
              borderRadius: 44,
              background: "linear-gradient(160deg, #f5a3cf, #a78bfa)",
            }}
          />
          {piezas.map(({ p, src }, i) => (
            <div
              key={p.id}
              style={{
                position: "absolute",
                left: inicio + i * hueco - 25,
                bottom: i % 2 ? 125 : 85,
                width: hueco + 50,
                height: 262,
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "center",
                transform: `rotate(${((i * 7) % 5) * 4 - 8}deg)`,
              }}
            >
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- esto se dibuja como imagen, no es una página
                <img src={src} alt="" style={{ maxWidth: hueco + 40, maxHeight: 260, objectFit: "contain" }} />
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: Math.min(100, hueco - 8),
                    height: 215,
                    padding: 2,
                    borderRadius: 18,
                    border: "3px solid #ddd0ff",
                    background: "linear-gradient(180deg, #ffffff, #f3ecff)",
                    color: "#7c3aed",
                    fontSize: Math.min(17, hueco / 5.4),
                    textAlign: "center",
                  }}
                >
                  {p.marca}
                </div>
              )}
            </div>
          ))}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 160,
              display: "flex",
              borderRadius: "26px 26px 52px 52px",
              border: "3px solid rgba(255,255,255,0.95)",
              background: "linear-gradient(160deg, rgba(255,240,250,0.88), rgba(205,188,255,0.86) 60%, rgba(150,215,255,0.9))",
            }}
          >
            <div style={{ position: "absolute", left: 26, right: 26, top: 22, height: 9, borderRadius: 9, background: "#ffffff" }} />
            <div style={{ position: "absolute", right: 64, top: 12, width: 20, height: 50, borderRadius: 12, background: "#f59e0b" }} />
          </div>
        </div>
      </div>
    ),
    size,
  );
}
