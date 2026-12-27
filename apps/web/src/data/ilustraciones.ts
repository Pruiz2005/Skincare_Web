/**
 * Dibujos propios para productos sin foto con licencia. Solo el tipo de envase y uno o dos
 * colores: sin logos, sin texto y sin copiar la etiqueta. Si el producto tiene foto, sale la foto.
 */
export type FormaEnvase =
  | "tubo"
  | "tubo-fino"
  | "dosificador"
  | "bomba"
  | "cuentagotas"
  | "botella"
  | "cilindro"
  | "tarro";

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
  "korres-yogur-griego-limpiador": { forma: "tubo", cuerpo: "#fcfcfb", tapon: "#f1f1f4", franja: "#7f93c9" },
  "fresh-soja-limpiador": { forma: "tubo", cuerpo: "#fdfcfa", tapon: "#f3f0ec", franja: "#cf9a9d" },
  "inkey-salicilico-limpiador": { forma: "botella", cuerpo: "#fafafa", tapon: "#3b3942", franja: "#4a4852" },
  "lrp-effaclar-micro-exfoliante": { forma: "tubo", cuerpo: "#3aa99b", tapon: "#f5f7f7", franja: "#d5efeb" },
  "clinique-moisture-surge-100h": { forma: "tarro", cuerpo: "#f9cdbd", tapon: "#c9ccd4", franja: "#fde9e1" },
  "vichy-mineral-89-sorbete": { forma: "tarro", cuerpo: "#7ccbdc", tapon: "#f7f9fb", franja: "#d5eff5" },
  "cetaphil-crema-dia": { forma: "bomba", cuerpo: "#fcfdfb", tapon: "#8fcf6a", franja: "#cfe8bd" },
  "the-ordinary-fitoceramidas": { forma: "tubo", cuerpo: "#c9c3bd", tapon: "#efedeb", franja: "#fbfaf9" },
  "avene-tolerance-hydra-10": { forma: "tubo-fino", cuerpo: "#fdfcfc", tapon: "#e6e8ee", franja: "#f0b9ab" },
  "vichy-vitamina-c": { forma: "cuentagotas", cuerpo: "#a3623a", tapon: "#e4e6eb", franja: "#e2dfe0" },
  "the-ordinary-ascorbyl-12": { forma: "cuentagotas", cuerpo: "#9a6336", tapon: "#f6f5f4", franja: "#fbfaf9" },
  "the-ordinary-retinol-03": { forma: "bomba", cuerpo: "#9a6336", tapon: "#f6f5f4", franja: "#fbfaf9" },
  "lrp-hyalu-b5-serum": { forma: "cuentagotas", cuerpo: "#3f9ccb", tapon: "#f6f8fa", franja: "#e3eef6" },
  "the-ordinary-niacinamida-10": { forma: "cuentagotas", cuerpo: "#e3e7e3", tapon: "#f8f7f6", franja: "#fdfdfc" },
  "the-ordinary-salicilico-2": { forma: "cuentagotas", cuerpo: "#8a5630", tapon: "#f6f5f4", franja: "#fbfaf9" },
  "the-ordinary-salicilico-2-agua": { forma: "cuentagotas", cuerpo: "#e6e8d8", tapon: "#f8f7f6", franja: "#fdfdfc" },
  "loreal-derma-control-serum": { forma: "cuentagotas", cuerpo: "#2f5d4c", tapon: "#f6f5f3", franja: "#f3f1ec" },
  "the-ordinary-lactico-5": { forma: "cuentagotas", cuerpo: "#f3d3b6", tapon: "#f8f7f6", franja: "#fdfdfc" },
  "sesderma-acglicolic": { forma: "cuentagotas", cuerpo: "#6f3b30", tapon: "#d8b377", franja: "#a56a5a" },
  "vichy-uv-clear": { forma: "bomba", cuerpo: "#fcfdfd", tapon: "#eceff3", franja: "#8cc4a4" },
  "nivea-uv-brillos": { forma: "tubo", cuerpo: "#e4eefb", tapon: "#f7f8fb", franja: "#f5c667" },
  "the-ordinary-uv-45": { forma: "bomba", cuerpo: "#fbfaf9", tapon: "#efedeb", franja: "#f2cf7c" },
  "sesderma-repaskin-sensibles": { forma: "cilindro", cuerpo: "#fdfcfa", tapon: "#f4f2ee", franja: "#f3bf52" },
};
