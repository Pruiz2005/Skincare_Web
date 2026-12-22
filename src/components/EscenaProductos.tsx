"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { RECORTES } from "@/data/recortes";

interface Pieza {
  id: string;
  /** Posición y tamaño dentro de la escena. */
  clase: string;
  giro: number;
  /** Cuánto se mueve con el ratón, en px: los de delante se mueven más. */
  profundidad: number;
  retraso: string;
}

const PIEZAS: readonly Pieza[] = [
  { id: "the-ordinary-nmf", clase: "top-[1%] left-[39%] h-[34%] z-0 opacity-90", giro: 6, profundidad: 8, retraso: "-3s" },
  { id: "deliplus-leche-limpiadora", clase: "top-[12%] left-[10%] h-[44%] z-0", giro: -14, profundidad: 14, retraso: "-1s" },
  { id: "vichy-mineral-89", clase: "top-[10%] right-[9%] h-[42%] z-0", giro: 12, profundidad: 14, retraso: "-5s" },
  { id: "bioderma-sebium-gel", clase: "bottom-[3%] left-[1%] h-[50%] z-20", giro: -9, profundidad: 30, retraso: "-2s" },
  { id: "babaria-vitamina-c", clase: "bottom-0 left-[33%] h-[43%] z-20", giro: 3, profundidad: 38, retraso: "-4s" },
  { id: "cosrx-aloe-sun", clase: "bottom-[4%] right-[1%] h-[49%] z-20", giro: 11, profundidad: 30, retraso: "-6s" },
];

/**
 * Portada: envases que flotan alrededor de una esfera de cristal, a distintas
 * profundidades. Se mueven con el ratón y se separan al bajar. Decorativa.
 */
export function EscenaProductos() {
  const escena = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let pendiente = 0;
    const mover = (e: PointerEvent) => {
      cancelAnimationFrame(pendiente);
      pendiente = requestAnimationFrame(() => {
        escena.current?.style.setProperty("--mx", String((e.clientX / window.innerWidth) * 2 - 1));
        escena.current?.style.setProperty("--my", String((e.clientY / window.innerHeight) * 2 - 1));
      });
    };
    window.addEventListener("pointermove", mover, { passive: true });
    return () => {
      cancelAnimationFrame(pendiente);
      window.removeEventListener("pointermove", mover);
    };
  }, []);

  return (
    <div ref={escena} aria-hidden className="relative mx-auto aspect-square w-full max-w-[34rem]">
      <div className="absolute inset-[10%] animate-girar-lento rounded-full bg-[conic-gradient(from_0deg,var(--color-holo-rosa),var(--color-holo-lila),var(--color-holo-cielo),var(--color-holo-menta),var(--color-holo-rosa))] opacity-70 blur-2xl" />
      <div className="absolute inset-[20%] z-10 rounded-full border border-white/80 bg-white/25 shadow-[inset_0_-30px_60px_rgb(167_139_250/0.35),inset_0_20px_40px_rgb(255_255_255/0.9),0_30px_80px_-20px_rgb(124_58_237/0.45)] backdrop-blur-[3px]" />
      <div className="absolute top-[27%] left-[31%] z-10 h-[12%] w-[18%] rotate-[-25deg] rounded-full bg-white/80 blur-md" />
      {PIEZAS.map((p, i) => {
        const foto = RECORTES[p.id];
        if (!foto) return null;
        return (
          <div key={p.id} className={`absolute ${p.clase}`} style={{ aspectRatio: `${foto.ancho} / ${foto.alto}` }}>
            <div className="dispersar h-full" style={{ "--lado": i % 3 === 0 ? -1 : i % 3 === 1 ? 0.3 : 1 } as React.CSSProperties}>
              <div
                className="h-full transition-transform duration-500 ease-out"
                style={{
                  transform: `translate3d(calc(var(--mx, 0) * ${p.profundidad}px), calc(var(--my, 0) * ${p.profundidad}px), 0) rotate(${p.giro}deg)`,
                }}
              >
                <div className="h-full animate-caer" style={{ animationDelay: `${150 + i * 90}ms` }}>
                  <Image
                    src={foto.src}
                    alt=""
                    width={foto.ancho}
                    height={foto.alto}
                    loading="eager"
                    className="h-full w-full animate-levitar drop-shadow-[0_18px_18px_rgb(76_29_149/0.35)]"
                    style={{ animationDelay: p.retraso }}
                  />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
