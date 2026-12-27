"use client";

import Link from "next/link";

/** Aviso para el test: hay que volver a la primera pregunta. */
export const EVENTO_REINICIAR_TEST = "skincare-app:reiniciar-test";

/**
 * Botón «Hacer el test» de la cabecera. Si ya se está en el test, el enlace no
 * cambia de página, así que además avisa al cuestionario para que empiece de nuevo.
 */
export function EnlaceTest() {
  return (
    <Link
      href="/cuestionario"
      transitionTypes={["adelante"]}
      onClick={() => window.dispatchEvent(new Event(EVENTO_REINICIAR_TEST))}
      className="boton-holo rounded-full px-4 py-2 text-sm whitespace-nowrap"
    >
      Hacer el test
    </Link>
  );
}
