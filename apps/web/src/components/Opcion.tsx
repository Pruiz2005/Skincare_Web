"use client";

interface Props {
  seleccionada: boolean;
  onClick: () => void;
  titulo: string;
  pista?: string;
  /** Emoji o símbolo decorativo que acompaña a la opción. */
  icono?: string;
  /** "radio" para elección única, "checkbox" para múltiple (solo cambia la accesibilidad y el icono). */
  modo?: "radio" | "checkbox";
}

/** Tarjeta grande seleccionable para las opciones del cuestionario. */
export function Opcion({ seleccionada, onClick, titulo, pista, icono, modo = "radio" }: Props) {
  return (
    <button
      type="button"
      role={modo}
      aria-checked={seleccionada}
      onClick={onClick}
      className={`group relative flex w-full items-center gap-4 rounded-2xl p-4 text-left transition duration-300 focus-visible:ring-2 focus-visible:ring-acento focus-visible:ring-offset-2 focus-visible:outline-none ${
        seleccionada
          ? "borde-holo scale-[1.01] shadow-[0_12px_36px_-10px_rgb(124_58_237/0.45)]"
          : "cristal hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-12px_rgb(124_58_237/0.3)]"
      }`}
    >
      {icono && (
        <span
          aria-hidden
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl transition-transform duration-300 group-hover:scale-110 ${
            seleccionada ? "bg-[linear-gradient(135deg,rgb(255_126_182/0.25),rgb(103_212_255/0.25))]" : "bg-white/80"
          }`}
        >
          {icono}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-tinta">{titulo}</span>
        {pista && <span className="mt-0.5 block text-sm text-tinta-suave">{pista}</span>}
      </span>
      <span
        aria-hidden
        className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 transition-all duration-300 ${
          modo === "radio" ? "rounded-full" : "rounded-lg"
        } ${
          seleccionada
            ? "scale-110 border-transparent bg-[linear-gradient(135deg,#ec4899,#8b5cf6,#3b82f6)] text-white shadow-[0_0_14px_rgb(139_92_246/0.6)]"
            : "border-tinta/20 bg-white/60"
        }`}
      >
        {seleccionada && <span className="text-xs leading-none font-bold">✓</span>}
      </span>
    </button>
  );
}
