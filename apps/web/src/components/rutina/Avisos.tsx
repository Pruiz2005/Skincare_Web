import type { Aviso } from "@/lib/dominio/rutina";

/**
 * Los avisos importantes (seguridad) están siempre a la vista. Los consejos se
 * pliegan para que los productos queden más cerca, pero se anuncia cuántos hay.
 */
export function Avisos({ avisos }: { avisos: readonly Aviso[] }) {
  const importantes = avisos.filter((a) => a.nivel === "importante");
  const consejos = avisos.filter((a) => a.nivel !== "importante");
  return (
    <>
      {importantes.length > 0 && (
        <ul className="mt-6 space-y-3">
          {importantes.map((a) => (
            <li key={a.mensaje} className="cristal flex gap-3 rounded-2xl border-l-4 border-l-amber-400 p-4 text-sm text-amber-950">
              <span aria-hidden className="text-lg leading-none">
                ⚠️
              </span>
              <span>{a.mensaje}</span>
            </li>
          ))}
        </ul>
      )}
      {consejos.length > 0 && (
        <details className="group cristal mt-3 rounded-2xl border-l-4 border-l-sky-400 text-sm text-sky-950">
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl p-4 font-medium focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="text-lg leading-none">
              💡
            </span>
            <span className="flex-1">
              {consejos.length === 1 ? "1 consejo para tu rutina" : `${consejos.length} consejos para tu rutina`}
            </span>
            <span aria-hidden className="transition-transform duration-300 group-open:rotate-180">
              ▾
            </span>
          </summary>
          <ul className="list-disc space-y-2 pr-4 pb-4 pl-12">
            {consejos.map((a) => (
              <li key={a.mensaje}>{a.mensaje}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
