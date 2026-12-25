"use client";

import Link from "next/link";

/** Fallo al cargar una página en directo, p. ej. si la API no responde al abrir un enlace compartido. */
export default function ErrorPagina({ retry }: { retry: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <section role="alert" className="cristal rounded-3xl p-6 text-center sm:p-8">
        <h1 className="font-display text-2xl font-semibold tracking-tight">No hemos podido cargar esta página</h1>
        <p className="mx-auto mt-2 max-w-lg text-tinta-suave">
          Ha fallado algo por nuestra parte. Suele arreglarse solo: espera un momento y vuelve a intentarlo.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <button type="button" className="boton-holo rounded-full px-7 py-3" onClick={retry}>
            Reintentar
          </button>
          <Link href="/" className="text-sm text-tinta-suave underline hover:text-acento">
            Ir al inicio
          </Link>
        </div>
      </section>
    </div>
  );
}
