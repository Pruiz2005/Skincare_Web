"use client";

interface Props {
  seleccionada: boolean;
  onClick: () => void;
  titulo: string;
  pista?: string;
  /** "radio" para elección única, "checkbox" para múltiple (solo cambia la accesibilidad y el icono). */
  modo?: "radio" | "checkbox";
}

/** Botón grande seleccionable para las opciones del cuestionario. */
export function Opcion({ seleccionada, onClick, titulo, pista, modo = "radio" }: Props) {
  return (
    <button
      type="button"
      role={modo}
      aria-checked={seleccionada}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
        seleccionada
          ? "border-rose-500 bg-rose-50 ring-1 ring-rose-500"
          : "border-stone-200 bg-white hover:border-stone-300"
      }`}
    >
      <span
        aria-hidden
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border ${
          modo === "radio" ? "rounded-full" : "rounded-md"
        } ${seleccionada ? "border-rose-600 bg-rose-600 text-white" : "border-stone-300"}`}
      >
        {seleccionada && <span className="text-xs leading-none">✓</span>}
      </span>
      <span>
        <span className="block font-medium text-stone-900">{titulo}</span>
        {pista && <span className="mt-0.5 block text-sm text-stone-500">{pista}</span>}
      </span>
    </button>
  );
}
