/**
 * Dibujos propios para productos sin foto con licencia. Solo el tipo de envase y uno o dos
 * colores: sin logos, sin texto y sin copiar la etiqueta. Si el producto tiene foto, sale la foto.
 */
export type FormaEnvase = "tubo" | "dosificador" | "cuentagotas" | "tubo-fino";

export interface Ilustracion {
  forma: FormaEnvase;
  cuerpo: string;
  tapon: string;
  /** Color de la franja que rompe el envase liso. */
  franja: string;
}

export const ILUSTRACIONES: Readonly<Record<string, Ilustracion>> = {
  "the-ordinary-glucoside-limpiador": { forma: "tubo", cuerpo: "#fbfaf9", tapon: "#e9e6e4", franja: "#b9aea8" },
  "the-ordinary-glicolipidos-limpiador": { forma: "tubo", cuerpo: "#fbfaf9", tapon: "#e9e6e4", franja: "#c9c5c2" },
  "the-ordinary-beta-glucano": { forma: "tubo", cuerpo: "#bdb7b1", tapon: "#efedeb", franja: "#fbfaf9" },
  "lrp-anthelios-oil-control": { forma: "tubo", cuerpo: "#fdfcfa", tapon: "#eceaf0", franja: "#f59a4a" },
  "lrp-cicaplast-b5-serum": { forma: "cuentagotas", cuerpo: "#fcfdff", tapon: "#e8ebf2", franja: "#8fcbee" },
  "loreal-derma-control-gel": { forma: "dosificador", cuerpo: "#2f5d4c", tapon: "#f6f5f3", franja: "#f3f1ec" },
  "nivea-derma-gel": { forma: "dosificador", cuerpo: "#6cc7a6", tapon: "#f4f8f7", franja: "#e2f5ee" },
  "cerave-serum-vitamina-c": { forma: "tubo-fino", cuerpo: "#fcfbfe", tapon: "#7a4a9e", franja: "#b48fd0" },
};
