"use client";

import { useEffect, useRef, ViewTransition } from "react";
import type { Producto } from "@/lib/dominio/producto";
import { FotoProducto } from "./FotoProducto";

export interface PiezaNeceser {
  pasoId: string;
  titulo: string;
  producto: Producto;
}

const nombre = (p: PiezaNeceser) => `neceser-${p.pasoId}`;
const CAIDA_MS = 260;
const ESPERA_FINAL_MS = 1100;

/** Pantalla que se ve una vez al terminar el test: los productos caen en un neceser y luego vuelan a la lista. */
export function NeceserAnimado({ piezas, onTerminar }: { piezas: readonly PiezaNeceser[]; onTerminar: () => void }) {
  const terminar = useRef(onTerminar);
  useEffect(() => {
    terminar.current = onTerminar;
  });
  useEffect(() => {
    const reloj = window.setTimeout(() => terminar.current(), 400 + piezas.length * CAIDA_MS + ESPERA_FINAL_MS);
    return () => window.clearTimeout(reloj);
  }, [piezas.length]);

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-8 bg-[radial-gradient(circle_at_50%_40%,#fff,#f3e8ff_55%,#dbeafe)] px-4">
      <p role="status" className="font-display text-2xl font-semibold sm:text-3xl">
        Llenando tu <span className="texto-holo">neceser</span>…
      </p>
      <div className="relative h-72 w-80 max-w-full sm:h-80 sm:w-[26rem]">
        {/* Parte de atrás, productos y parte de delante, para que queden dentro. */}
        <div aria-hidden className="absolute inset-x-2 top-[38%] bottom-0 rounded-[2.2rem] bg-[linear-gradient(160deg,#f9a8d4,#a78bfa_55%,#7dd3fc)] opacity-50" />
        <div className="absolute inset-x-8 bottom-20 flex items-end justify-center">
          {piezas.map((p, i) => (
            <div key={p.pasoId} className="-mx-4 animate-al-neceser" style={{ animationDelay: `${400 + i * CAIDA_MS}ms` }}>
              <div style={{ rotate: `${((i * 7) % 5) * 5 - 10}deg`, translate: `0 ${i % 2 ? -34 : 0}px` }}>
                <ViewTransition name={nombre(p)} share="vuelo" default="none">
                  <FotoProducto producto={p.producto} tamano={96} />
                </ViewTransition>
              </div>
            </div>
          ))}
        </div>
        <div
          aria-hidden
          className="absolute inset-x-0 top-[62%] bottom-0 animate-latir-neceser rounded-t-2xl rounded-b-[2.4rem] border border-white/90 bg-[linear-gradient(160deg,rgb(255_255_255/0.55),rgb(196_181_253/0.45)_60%,rgb(125_211_252/0.5))] shadow-[0_30px_60px_-18px_rgb(76_29_149/0.55)] backdrop-blur-[1px]"
        >
          <div className="absolute inset-x-5 top-3 h-1.5 rounded-full bg-[repeating-linear-gradient(90deg,#fff_0_5px,#c4b5fd_5px_9px)]" />
          <div className="absolute top-1.5 right-10 h-7 w-3 rounded-full bg-[linear-gradient(#fde68a,#f59e0b)] shadow" />
        </div>
      </div>
      <button
        type="button"
        onClick={onTerminar}
        className="rounded-full px-5 py-2 text-sm font-medium text-tinta-suave underline-offset-4 hover:text-acento hover:underline focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none"
      >
        Saltar
      </button>
    </div>
  );
}

/** Resumen de la rutina de un vistazo: cada foto lleva a su paso. */
export function TiraNeceser({
  piezas,
  sinProducto,
  oculta,
  onIr,
}: {
  piezas: readonly PiezaNeceser[];
  /** Títulos de los pasos para los que no hay ningún producto adecuado. */
  sinProducto: readonly string[];
  /** Mientras se ve la animación, las fotos están en ella: aquí solo se guarda el hueco. */
  oculta: boolean;
  onIr: (pasoId: string) => void;
}) {
  return (
    <section aria-labelledby="titulo-neceser" className="cristal mt-8 rounded-3xl p-5 sm:p-6">
      <h2 id="titulo-neceser" className="font-display font-semibold">
        Tu neceser
      </h2>
      <ul className="mt-3 flex gap-3 overflow-x-auto p-1 pb-2">
        {piezas.map((p) => (
          <li key={p.pasoId} className="shrink-0">
            <button
              type="button"
              onClick={() => onIr(p.pasoId)}
              title={`${p.producto.marca} ${p.producto.nombre}`}
              className="flex w-24 flex-col items-center rounded-2xl p-2 text-center transition duration-300 hover:-translate-y-1 hover:bg-white focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none"
            >
              {oculta ? (
                <span className="h-16 w-16" />
              ) : (
                <ViewTransition name={nombre(p)} share="vuelo" default="none">
                  <FotoProducto producto={p.producto} tamano={64} />
                </ViewTransition>
              )}
              <span className="mt-2 line-clamp-2 text-xs text-tinta-suave">{p.titulo}</span>
            </button>
          </li>
        ))}
      </ul>
      {sinProducto.length > 0 && (
        <p className="mt-2 text-xs text-tinta-suave">Sin producto adecuado por ahora: {sinProducto.join(", ")}.</p>
      )}
    </section>
  );
}
