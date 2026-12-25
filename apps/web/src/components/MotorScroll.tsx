"use client";

import { useEffect } from "react";

const entre0y1 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Hace avanzar las animaciones de la portada según lo que se ha bajado. Se usa
 * JavaScript y no `animation-timeline` porque muchos móviles aún no lo admiten.
 * Solo escribe variables CSS; las animaciones están en globals.css.
 */
export function MotorScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pendiente = 0;
    const pintar = () => {
      pendiente = 0;
      const alto = window.innerHeight;
      // Primero se mide todo y después se escribe, para no recalcular la página varias veces.
      const cambios: [HTMLElement, string, number][] = [];
      for (const viaje of document.querySelectorAll<HTMLElement>(".viaje")) {
        const escena = viaje.querySelector<HTMLElement>(".viaje-escena");
        const recorrido = viaje.offsetHeight - (escena?.offsetHeight ?? 0);
        if (recorrido > 0) cambios.push([viaje, "--avance", entre0y1(-viaje.getBoundingClientRect().top / recorrido)]);
      }
      for (const envase of document.querySelectorAll<HTMLElement>(".dispersar")) {
        cambios.push([envase, "--bajada", entre0y1(window.scrollY / (alto * 0.9))]);
      }
      for (const bloque of document.querySelectorAll<HTMLElement>(".revelar")) {
        const caja = bloque.getBoundingClientRect();
        cambios.push([bloque, "--visto", entre0y1((alto - caja.top) / ((alto + caja.height) * 0.3))]);
      }
      for (const [elemento, variable, valor] of cambios) elemento.style.setProperty(variable, valor.toFixed(4));
    };
    const pedir = () => {
      pendiente ||= requestAnimationFrame(pintar);
    };
    pedir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => {
      cancelAnimationFrame(pendiente);
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
    };
  }, []);
  return null;
}
