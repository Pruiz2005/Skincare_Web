"use client";

import { useState } from "react";
import { ASUNTO_COMPARTIR, enlaceCorreo, enlaceWhatsApp, textoRutina, type RutinaCompartida } from "@/lib/compartir-rutina";

const BOTON =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-acento focus-visible:ring-offset-2 focus-visible:outline-none";
const BOTON_CLARO = `${BOTON} bg-white text-tinta shadow-sm hover:text-acento`;

/**
 * Envía la rutina a otra persona desde el propio dispositivo: la web no guarda la rutina
 * ni recibe el mensaje; los productos van en el enlace. Solo se muestra en el navegador (la rutina necesita el perfil).
 */
export function CompartirRutina({ rutina }: { rutina: RutinaCompartida }) {
  const [copia, setCopia] = useState<{ texto: string; estado: "copiado" | "error" } | null>(null);
  const texto = textoRutina(rutina, `${window.location.origin}/`);
  // Si después de copiar se cambia un producto, el aviso ya no vale.
  const estado = copia?.texto === texto ? copia.estado : null;
  const hayMenu = typeof navigator.share === "function";

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopia({ texto, estado: "copiado" });
    } catch {
      setCopia({ texto, estado: "error" });
    }
  };
  const abrirMenu = async () => {
    try {
      await navigator.share({ title: ASUNTO_COMPARTIR, text: texto });
    } catch {
      // La persona ha cerrado el menú sin compartir.
    }
  };

  return (
    <section
      aria-labelledby="titulo-compartir"
      className="cristal superficie-clara mx-auto mt-12 max-w-3xl rounded-3xl p-6 text-center sm:p-8"
    >
      <h2 id="titulo-compartir" className="font-display text-2xl font-semibold tracking-tight">
        Comparte tu <span className="texto-holo">rutina</span>
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-tinta-suave">
        Al enviarla se ve una tarjeta con tu neceser. Van solo los pasos y los productos: tu edad, tu tipo de piel y tus
        datos de salud no se incluyen.
      </p>
      <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap sm:justify-center">
        <a href={enlaceWhatsApp(texto)} target="_blank" rel="noopener noreferrer" className={`${BOTON} bg-[#0b7a43] text-white shadow-md`}>
          <span aria-hidden>💬</span> WhatsApp
        </a>
        <a href={enlaceCorreo(texto)} className={BOTON_CLARO}>
          <span aria-hidden>✉️</span> Correo
        </a>
        <button type="button" onClick={copiar} className={BOTON_CLARO}>
          <span aria-hidden>📋</span> {estado === "copiado" ? "¡Copiado!" : "Copiar texto"}
        </button>
        {hayMenu && (
          <button type="button" onClick={abrirMenu} className={BOTON_CLARO}>
            <span aria-hidden>📤</span> Otra app
          </button>
        )}
      </div>
      <p role="status" className="mt-3 text-xs text-tinta-suave empty:hidden">
        {estado === "copiado" && "Texto copiado: ya puedes pegarlo donde quieras."}
        {estado === "error" && "No se ha podido copiar. Abre el mensaje de abajo y cópialo a mano."}
      </p>
      <details className="mt-4 text-left text-sm">
        <summary className="cursor-pointer text-center font-medium text-acento">Ver el mensaje</summary>
        <p className="mt-3 rounded-2xl bg-white/80 p-4 break-words whitespace-pre-line text-tinta">{texto}</p>
      </details>
    </section>
  );
}
