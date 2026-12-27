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
  bomba: {
    cuerpo: "M40 58H60Q75 61 75 76V144Q75 152 67 152H33Q25 152 25 144V76Q25 61 40 58Z",
    tapon: "M40 14Q41 7 48 7L64 10V16L59 18V28Q64 28 64 33V55H36V33Q36 28 41 28Z",
    franja: "M25 98H75V120H25Z",
    brillo: "M31 80Q31 71 36 68V146H31Z",
  },
  botella: {
    cuerpo: "M40 38H60Q76 42 76 58V142Q76 152 66 152H34Q24 152 24 142V58Q24 42 40 38Z",
    tapon: "M38 10Q38 7 41 7H59Q62 7 62 10V35H38Z",
    franja: "M24 104H76V126H24Z",
    brillo: "M31 62Q31 53 36 50V145H31Z",
  },
  cilindro: {
    cuerpo: "M34 48H66V147Q66 152 61 152H39Q34 152 34 147Z",
    tapon: "M34 14Q34 8 40 8H60Q66 8 66 14V45H34Z",
    franja: "M34 90H66V110H34Z",
    brillo: "M39 54H43V146H39Z",
  },
  tarro: {
    cuerpo: "M10 78H90L95 124Q95 134 84 134H16Q5 134 5 124Z",
    tapon: "M11 52Q11 46 17 46H83Q89 46 89 52V75H11Z",
    franja: "M7.8 98H92.2L94.3 117H5.7Z",
    brillo: "M17 83H24L21 128H14Z",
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
