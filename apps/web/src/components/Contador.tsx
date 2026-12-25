"use client";

import { useEffect, useRef, useState } from "react";

const DURACION_MS = 1400;

/**
 * Número que sube desde 0 hasta `valor` cuando aparece en pantalla.
 * Con "reducir movimiento" activado, o sin IntersectionObserver, muestra el valor directamente.
 */
export function Contador({ valor }: { valor: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [mostrado, setMostrado] = useState(valor);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada?.isIntersecting) return;
      observador.disconnect();
      const inicio = performance.now();
      const paso = (ahora: number) => {
        const t = Math.min(1, (ahora - inicio) / DURACION_MS);
        const suavizado = 1 - Math.pow(1 - t, 3);
        setMostrado(Math.round(valor * suavizado));
        if (t < 1) frame = requestAnimationFrame(paso);
      };
      setMostrado(0);
      frame = requestAnimationFrame(paso);
    });
    observador.observe(el);
    return () => {
      observador.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [valor]);

  return (
    <span ref={ref} className="tabular-nums">
      {mostrado}
    </span>
  );
}
