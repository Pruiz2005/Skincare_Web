/**
 * Ingredientes (o familias de ingredientes) con los que trabajan las reglas.
 * Las reglas piden ingredientes; los productos declaran cuáles contienen.
 */

export const INGREDIENTES = [
  "ceramidas",
  "acido-hialuronico",
  "glicerina",
  "urea",
  "escualano",
  "pantenol",
  "centella",
  "niacinamida",
  "zinc",
  "acido-salicilico",
  "acido-azelaico",
  "retinoide",
  "vitamina-c",
  "aha",
  "despigmentante",
  "filtros-solares",
] as const;
export type Ingrediente = (typeof INGREDIENTES)[number];

export interface InfoIngrediente {
  nombre: string;
  /** Explicación para alguien sin conocimientos científicos. */
  queHace: string;
}

export const INFO_INGREDIENTES: Record<Ingrediente, InfoIngrediente> = {
  ceramidas: {
    nombre: "Ceramidas",
    queHace: "Son grasas que forman parte natural de la barrera de la piel; ayudan a repararla y a que no pierda agua.",
  },
  "acido-hialuronico": {
    nombre: "Ácido hialurónico",
    queHace: "Atrae y retiene agua en la superficie de la piel, que se ve y se nota más hidratada.",
  },
  glicerina: {
    nombre: "Glicerina",
    queHace: "Un hidratante clásico, barato y muy eficaz que atrae agua hacia la piel.",
  },
  urea: {
    nombre: "Urea",
    queHace: "Hidrata y suaviza la piel áspera o muy seca.",
  },
  escualano: {
    nombre: "Escualano",
    queHace: "Un aceite ligero parecido a los de la propia piel que la suaviza sin dejarla grasa.",
  },
  pantenol: {
    nombre: "Pantenol (provitamina B5)",
    queHace: "Calma y ayuda a recuperar la piel irritada o reseca.",
  },
  centella: {
    nombre: "Centella asiática",
    queHace: "Extracto vegetal que se usa para calmar la piel irritada.",
  },
  niacinamida: {
    nombre: "Niacinamida (vitamina B3)",
    queHace: "Ayuda con las rojeces, las manchas y el exceso de grasa, y suele tolerarse muy bien.",
  },
  zinc: {
    nombre: "Zinc",
    queHace: "Ayuda a controlar el exceso de grasa.",
  },
  "acido-salicilico": {
    nombre: "Ácido salicílico (BHA)",
    queHace: "Entra en el poro y lo limpia por dentro; útil para granos, puntos negros y poros.",
  },
  "acido-azelaico": {
    nombre: "Ácido azelaico",
    queHace: "Reduce granos, rojeces y manchas, y es de los activos que mejor se toleran.",
  },
  retinoide: {
    nombre: "Retinoides (retinol y derivados)",
    queHace: "Derivados de la vitamina A que renuevan la piel; son los que más evidencia tienen contra las arrugas.",
  },
  "vitamina-c": {
    nombre: "Vitamina C",
    queHace: "Antioxidante que aporta luminosidad y ayuda a unificar el tono; complementa al protector solar.",
  },
  aha: {
    nombre: "Alfa-hidroxiácidos (AHA: glicólico, láctico)",
    queHace: "Exfolian la superficie de la piel para que se vea más lisa y luminosa.",
  },
  despigmentante: {
    nombre: "Activos antimanchas",
    queHace: "Ingredientes que frenan la producción de pigmento para que las manchas se aclaren o no aparezcan.",
  },
  "filtros-solares": {
    nombre: "Filtros solares",
    queHace: "Protegen de la radiación ultravioleta, la principal causa de manchas y envejecimiento.",
  },
};
