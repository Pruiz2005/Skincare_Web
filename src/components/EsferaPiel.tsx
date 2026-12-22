import type { Objetivo, Problema, TipoPiel } from "@/lib/dominio/perfil";

interface Props {
  tipoPiel: TipoPiel | undefined;
  problemas: readonly Problema[];
  objetivos: readonly Objetivo[];
}

/** Color de base e intensidad del brillo según el tipo de piel. */
const ASPECTO: Record<TipoPiel | "sin-elegir", { centro: string; borde: string; brillo: number }> = {
  "sin-elegir": { centro: "#ffffff", borde: "#d8ccff", brillo: 0.45 },
  seca: { centro: "#fff6ea", borde: "#e6cdb8", brillo: 0.08 },
  normal: { centro: "#fff7fb", borde: "#f3c4dc", brillo: 0.5 },
  mixta: { centro: "#f6fbff", borde: "#c3c6fb", brillo: 0.7 },
  grasa: { centro: "#f2feff", borde: "#b4c6f8", brillo: 1 },
  sensible: { centro: "#fff1f4", borde: "#f9a8bb", brillo: 0.35 },
};

// Posiciones fijas repartidas en espiral dentro de la esfera.
const PUNTOS = Array.from({ length: 40 }, (_, i) => {
  const r = 78 * Math.sqrt((i + 0.5) / 40);
  const a = i * 2.39996;
  return { x: Math.round(100 + r * Math.cos(a)), y: Math.round(100 + r * Math.sin(a)) };
});
const cada = (n: number, desde = 0) => PUNTOS.filter((_, i) => i % n === desde);

function Capa({ visible, children }: { visible: boolean; children: React.ReactNode }) {
  return (
    <g className="transition-opacity duration-700" style={{ opacity: visible ? 1 : 0 }}>
      {children}
    </g>
  );
}

/**
 * Dibujo abstracto de la piel que cambia con las respuestas del test. Es solo
 * decorativo: no analiza nada ni es un diagnóstico.
 */
export function EsferaPiel({ tipoPiel, problemas, objetivos }: Props) {
  const { centro, borde, brillo } = ASPECTO[tipoPiel ?? "sin-elegir"];
  const hay = (p: Problema) => problemas.includes(p);
  const busca = (o: Objetivo) => objetivos.includes(o);
  return (
    <svg viewBox="0 0 200 200" aria-hidden className="h-28 w-28 animate-flotar overflow-visible sm:h-36 sm:w-36">
      <defs>
        <radialGradient id="piel-base" cx="38%" cy="32%" r="75%">
          <stop offset="0%" className="transition-all duration-700" style={{ stopColor: centro }} />
          <stop offset="100%" className="transition-all duration-700" style={{ stopColor: borde }} />
        </radialGradient>
        <radialGradient id="piel-rubor">
          <stop offset="0%" stopColor="#fb7185" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="piel-halo">
          <stop offset="62%" stopColor="#fde68a" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="piel-calma">
          <stop offset="60%" stopColor="#7ef0c9" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#7ef0c9" stopOpacity="0" />
        </radialGradient>
        <clipPath id="piel-borde">
          <circle cx="100" cy="100" r="90" />
        </clipPath>
      </defs>
      <Capa visible={busca("luminosidad")}>
        <circle cx="100" cy="100" r="132" fill="url(#piel-halo)" />
      </Capa>
      <Capa visible={busca("calmar-piel")}>
        <circle cx="100" cy="100" r="124" fill="url(#piel-calma)" />
      </Capa>
      <circle cx="100" cy="100" r="90" fill="url(#piel-base)" stroke="white" strokeOpacity="0.9" strokeWidth="2" />
      <g clipPath="url(#piel-borde)">
        <Capa visible={hay("rojeces") || tipoPiel === "sensible"}>
          <circle cx="62" cy="112" r="42" fill="url(#piel-rubor)" />
          <circle cx="142" cy="106" r="42" fill="url(#piel-rubor)" />
        </Capa>
        <Capa visible={hay("poros")}>
          {cada(1).map((p) => (
            <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r="1.4" fill="#6d5a8c" opacity="0.35" />
          ))}
        </Capa>
        <Capa visible={hay("manchas")}>
          {cada(7, 3).map((p, i) => (
            <ellipse key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} rx={9 + (i % 3) * 3} ry={6 + (i % 2) * 3} fill="#c79a78" opacity="0.32" />
          ))}
        </Capa>
        <Capa visible={hay("textura")}>
          {cada(3, 1).map((p) => (
            <g key={`${p.x}-${p.y}`}>
              <circle cx={p.x} cy={p.y} r="6" fill="#5b4a7d" opacity="0.14" />
              <circle cx={p.x - 1.5} cy={p.y - 2} r="4.5" fill="white" opacity="0.65" />
            </g>
          ))}
        </Capa>
        <Capa visible={hay("acne")}>
          {cada(8, 2).map((p) => (
            <g key={`${p.x}-${p.y}`}>
              <circle cx={p.x} cy={p.y} r="6" fill="#f9a8d4" opacity="0.4" />
              <circle cx={p.x} cy={p.y} r="2.6" fill="#f472b6" opacity="0.75" />
            </g>
          ))}
        </Capa>
        <Capa visible={hay("arrugas")}>
          {[58, 72, 86].map((y) => (
            <path key={y} d={`M52 ${y}q24 -11 48 0t48 0`} fill="none" stroke="#7c6a99" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          ))}
        </Capa>
        <Capa visible={hay("deshidratacion") || tipoPiel === "seca"}>
          <path
            d="M40 150l18-14 10 12 20-16 14 14M118 160l12-16 16 8 10-18M58 136l-6-16M130 144l-6-14"
            fill="none"
            stroke="#a98467"
            strokeWidth="1.8"
            strokeLinejoin="round"
            opacity="0.6"
          />
        </Capa>
        {/* Brillo: casi nada en la piel seca, mucho en la grasa. */}
        <g className="transition-opacity duration-700" style={{ opacity: busca("controlar-brillos") ? brillo * 0.3 : brillo }}>
          <ellipse cx="68" cy="56" rx="26" ry="14" fill="white" opacity="0.95" transform="rotate(-32 68 56)" />
          <ellipse cx="136" cy="146" rx="20" ry="7" fill="white" opacity="0.7" transform="rotate(-38 136 146)" />
          <circle cx="98" cy="40" r="5" fill="white" />
        </g>
      </g>
      <Capa visible={busca("prevenir-envejecimiento")}>
        <circle cx="100" cy="100" r="99" fill="none" stroke="#8b5cf6" strokeWidth="3" strokeDasharray="14 9" strokeLinecap="round" />
      </Capa>
    </svg>
  );
}
