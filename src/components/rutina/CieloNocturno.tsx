/** Punto de la pantalla desde el que se extiende la noche (el centro del botón pulsado). */
export interface Origen {
  x: number;
  y: number;
}

// Posiciones fijas: iguales en servidor y navegador, y repartidas sin formar filas.
const ESTRELLAS = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 61.8) % 100,
  y: (i * 37.7 + (i % 5) * 9) % 100,
  tamano: 1 + (i % 3),
  retraso: -((i * 7) % 40) / 10,
}));

/**
 * Fondo de noche que se abre en círculo desde el interruptor y se recoge al
 * volver a la mañana. Solo decorativo. Los colores del texto cambian en
 * globals.css cuando existe `[data-momento="noche"]`.
 */
export function CieloNocturno({ noche, origen }: { noche: boolean; origen: Origen | null }) {
  const centro = origen ? `${origen.x}px ${origen.y}px` : "50% 50%";
  return (
    <div
      aria-hidden
      data-momento={noche ? "noche" : "manana"}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[radial-gradient(120%_90%_at_80%_0%,#5b3fb5_0%,#2a1b6b_40%,#140d38_100%)] cielo-nocturno"
      style={{ "--radio": noche ? "150vmax" : "0px", "--centro": centro } as React.CSSProperties}
    >
      <div className="absolute top-28 right-[8%] h-20 w-20 rounded-full opacity-30 lg:opacity-100 bg-[radial-gradient(circle_at_35%_35%,#fffdf2,#e9dcff_60%,#b9a3f5)] shadow-[0_0_70px_18px_rgb(233_220_255/0.45)] sm:h-28 sm:w-28" />
      {ESTRELLAS.map((e, i) => (
        <span
          key={i}
          className={`absolute animate-titilar rounded-full bg-white ${noche ? "" : "[animation-play-state:paused]"}`}
          style={{ left: `${e.x}%`, top: `${e.y}%`, width: e.tamano, height: e.tamano, animationDelay: `${e.retraso}s` }}
        />
      ))}
    </div>
  );
}
