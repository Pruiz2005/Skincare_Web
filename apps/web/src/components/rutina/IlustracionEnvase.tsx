import type { FormaEnvase, Ilustracion } from "@/data/ilustraciones";

/** Trazados en un lienzo de 100 × 160. */
const FORMAS: Record<FormaEnvase, { cuerpo: string; tapon: string; franja: string; brillo: string }> = {
  tubo: {
    cuerpo: "M22 8H78L72 122H28Z",
    tapon: "M29 125H71V146Q71 152 65 152H35Q29 152 29 146Z",
    franja: "M25.2 68H74.8L73.7 90H26.3Z",
    brillo: "M31 14H38L40 116H35Z",
  },
  "tubo-fino": {
    cuerpo: "M32 8H68L63 112H37Z",
    tapon: "M39 115H61V148Q61 152 57 152H43Q39 152 39 148Z",
    franja: "M34.5 60H65.5L64.5 80H35.5Z",
    brillo: "M38 14H43L45 106H41.5Z",
  },
  dosificador: {
    cuerpo: "M40 50H60Q76 53 76 70V144Q76 152 68 152H32Q24 152 24 144V70Q24 53 40 50Z",
    tapon: "M38 10Q38 6 42 6H72Q80 7 81 14L78 15Q74 13 60 13H55V28H60Q63 28 63 31V47H37V31Q37 28 40 28H45V13H42Q38 13 38 10Z",
    franja: "M24 88H76V114H24Z",
    brillo: "M31 72Q31 64 36 61V146H31Z",
  },
  cuentagotas: {
    cuerpo: "M41 64H59V70Q74 75 74 90V144Q74 152 66 152H34Q26 152 26 144V90Q26 75 41 70Z",
    tapon: "M43 14Q43 6 50 6T57 14V34H61Q63 34 63 36V61H37V36Q37 34 39 34H43Z",
    franja: "M26 104H74V126H26Z",
    brillo: "M32 92Q32 85 37 81V146H32Z",
  },
};

/** Dibujo propio de un envase; no reproduce ninguna foto, etiqueta ni logo. */
export function IlustracionEnvase({ ilustracion, alto }: { ilustracion: Ilustracion; alto: number }) {
  const f = FORMAS[ilustracion.forma];
  return (
    <svg aria-hidden viewBox="0 0 100 160" height={alto} width={(alto * 100) / 160}>
      <g stroke="#5b5276" strokeOpacity={0.4} strokeWidth={2} strokeLinejoin="round">
        <path d={f.tapon} fill={ilustracion.tapon} />
        <path d={f.cuerpo} fill={ilustracion.cuerpo} />
      </g>
      <path d={f.franja} fill={ilustracion.franja} />
      <path d={f.brillo} fill="#fff" opacity={0.45} />
    </svg>
  );
}
