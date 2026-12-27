import {
  edadMinima,
  esPielSensible,
  type Ingrediente,
  type Perfil,
  tieneObjetivo,
  tieneProblema,
} from "@skincare/contrato";
import type { PasoNuevo, Regla, RutinaEnConstruccion } from "./regla.ts";
import type { Paso } from "./rutina.ts";
import { REF } from "./referencias.ts";

/* ------------------------------------------------------------------ */
/* Plantillas de pasos                                                 */
/* ------------------------------------------------------------------ */

/** Prioridades: menor = más importante. Los esenciales nunca se quitan por presupuesto. */
const PRIORIDAD = {
  fotoprotector: 1,
  limpiador: 2,
  hidratante: 3,
  desmaquillante: 4,
  tratamientoAcne: 5,
  azelaico: 6,
  retinoide: 7,
  vitaminaC: 8,
  serumHidratante: 9,
  aha: 10,
} as const;

function limpiador(preferidos: readonly Ingrediente[] = []): PasoNuevo {
  return {
    id: "limpiador",
    categoria: "limpiador",
    momentos: ["manana", "noche"],
    titulo: "Limpiador suave",
    instrucciones:
      "Masajea con agua tibia durante 30-60 segundos y aclara. Si tu piel es seca o sensible, por la mañana te basta con agua.",
    ingredientesRequeridos: [],
    ingredientesPreferidos: preferidos,
    frecuencia: { tipo: "diaria" },
    esencial: true,
    prioridad: PRIORIDAD.limpiador,
  };
}

function hidratante(preferidos: readonly Ingrediente[] = []): PasoNuevo {
  return {
    id: "hidratante",
    categoria: "hidratante",
    momentos: ["manana", "noche"],
    titulo: "Crema hidratante",
    instrucciones: "Aplícala sobre la piel limpia (y después de los sérums o tratamientos), por la mañana y por la noche.",
    ingredientesRequeridos: [],
    ingredientesPreferidos: preferidos,
    frecuencia: { tipo: "diaria" },
    esencial: true,
    prioridad: PRIORIDAD.hidratante,
  };
}

function fotoprotector(preferidos: readonly Ingrediente[] = []): PasoNuevo {
  return {
    id: "fotoprotector",
    categoria: "fotoprotector",
    momentos: ["manana"],
    titulo: "Protector solar SPF 50",
    instrucciones:
      "Último paso de la mañana, todos los días del año aunque esté nublado. Usa unos dos dedos de producto para cara y cuello, y vuelve a aplicarlo cada 2-3 horas si estás al aire libre.",
    ingredientesRequeridos: ["filtros-solares"],
    ingredientesPreferidos: preferidos,
    frecuencia: { tipo: "diaria" },
    esencial: true,
    prioridad: PRIORIDAD.fotoprotector,
  };
}

const PASO_AZELAICO: PasoNuevo = {
  id: "acido-azelaico",
  categoria: "tratamiento",
  momentos: ["noche"],
  titulo: "Tratamiento con ácido azelaico",
  instrucciones:
    "Una capa fina sobre la piel limpia y seca, antes de la crema. Al principio puede picar un poco; si molesta, úsalo en noches alternas las primeras semanas.",
  ingredientesRequeridos: ["acido-azelaico"],
  ingredientesPreferidos: [],
  frecuencia: { tipo: "diaria" },
  esencial: false,
  prioridad: PRIORIDAD.azelaico,
};

/* ------------------------------------------------------------------ */
/* Utilidades para las condiciones                                     */
/* ------------------------------------------------------------------ */

function tienePaso(rutina: RutinaEnConstruccion, id: string): boolean {
  return rutina.pasos.some((p) => p.id === id);
}

/** ¿Lleva la rutina retinoide y además otro tratamiento que irrita si coinciden la misma noche? */
function combinaRetinoide(pasos: readonly Paso[]): boolean {
  const ids = pasos.map((p) => p.id);
  return ids.includes("retinoide") && ["exfoliante-aha", "acido-azelaico", "tratamiento-acne"].some((id) => ids.includes(id));
}

/** Ingredientes que cuentan como "activo" para la introducción gradual. */
const INGREDIENTES_ACTIVOS: readonly Ingrediente[] = [
  "acido-salicilico",
  "acido-azelaico",
  "retinoide",
  "vitamina-c",
  "aha",
  "despigmentante",
];

export function esPasoActivo(paso: Paso): boolean {
  return paso.ingredientesRequeridos.some((i) => INGREDIENTES_ACTIVOS.includes(i));
}

/** Cuántos activos a la vez según la experiencia del usuario. */
export function limiteActivos(perfil: Perfil): number {
  const porExperiencia = { ninguna: 1, algo: 3, avanzada: 5 }[perfil.experienciaActivos];
  return tieneObjetivo(perfil, "rutina-sencilla") ? Math.min(porExperiencia, 2) : porExperiencia;
}

/* ------------------------------------------------------------------ */
/* Reglas                                                              */
/* ------------------------------------------------------------------ */

export const REGLAS: readonly Regla[] = [
  /* --- Base: para todo el mundo ------------------------------------ */
  {
    id: "R01",
    nombre: "Protector solar diario",
    orden: 10,
    aplica: () => true,
    efectos: () => [{ tipo: "anadir-paso", paso: fotoprotector() }],
    justificacion:
      "El sol es la principal causa del envejecimiento visible de la piel y de las manchas. En un ensayo con 903 adultos, quienes usaron protector solar a diario durante 4,5 años no mostraron aumento detectable del envejecimiento cutáneo, frente a quienes lo usaban solo a veces.",
    evidencia: "alta",
    referencias: [REF.hughes2013],
  },
  {
    id: "R02",
    nombre: "Limpieza suave mañana y noche",
    orden: 10,
    aplica: () => true,
    efectos: () => [{ tipo: "anadir-paso", paso: limpiador() }],
    justificacion:
      "Limpiar retira grasa, suciedad y restos de protector solar. Los limpiadores con tensioactivos suaves (syndets) resecan e irritan menos que los jabones tradicionales, que dañan la barrera de la piel.",
    evidencia: "moderada",
    referencias: [REF.draelos2018],
  },
  {
    id: "R03",
    nombre: "Desmaquillar antes de limpiar",
    orden: 10,
    aplica: (p) => p.usaMaquillaje,
    efectos: () => [
      {
        tipo: "anadir-paso",
        paso: {
          id: "desmaquillante",
          categoria: "desmaquillante",
          momentos: ["noche"],
          titulo: "Desmaquillante (primera limpieza)",
          instrucciones:
            "Por la noche, retira primero el maquillaje con un algodón o con las manos y después usa tu limpiador habitual.",
          ingredientesRequeridos: [],
          ingredientesPreferidos: [],
          frecuencia: { tipo: "diaria" },
          esencial: false,
          prioridad: PRIORIDAD.desmaquillante,
        },
      },
    ],
    justificacion:
      "El maquillaje y algunos protectores resistentes al agua no se van del todo con un limpiador normal. Una primera limpieza con agua micelar o aceite los disuelve sin frotar. En un estudio pequeño, un desmaquillante en aceite retiró más del 90 % de la base de maquillaje sin irritar.",
    evidencia: "consenso",
    referencias: [REF.desmaquillanteAceite2017],
  },
  {
    id: "R04",
    nombre: "Hidratante para todos los tipos de piel",
    orden: 10,
    aplica: () => true,
    efectos: () => [{ tipo: "anadir-paso", paso: hidratante() }],
    justificacion:
      "La hidratante ayuda a mantener la barrera de la piel y reduce la pérdida de agua. Es la base de cualquier rutina y ayuda a tolerar mejor los tratamientos activos.",
    evidencia: "moderada",
    referencias: [REF.purnamawati2017],
  },

  /* --- Según el tipo de piel --------------------------------------- */
  {
    id: "R05",
    nombre: "Piel seca: reparar la barrera",
    orden: 20,
    aplica: (p) => p.tipoPiel === "seca",
    efectos: () => [
      { tipo: "anadir-paso", paso: hidratante(["ceramidas", "urea", "escualano", "glicerina"]) },
      { tipo: "anadir-paso", paso: limpiador(["ceramidas", "glicerina"]) },
    ],
    justificacion:
      "La piel seca tiene menos lípidos en su barrera. Las cremas con ceramidas (lípidos propios de la piel), humectantes como la glicerina o la urea y emolientes como el escualano ayudan a recuperarla. Un limpiador en crema evita resecarla más.",
    evidencia: "moderada",
    referencias: [REF.purnamawati2017],
  },
  {
    id: "R06",
    nombre: "Piel grasa o mixta: limpieza que controle la grasa e hidratante ligera",
    orden: 20,
    aplica: (p) => p.tipoPiel === "grasa" || p.tipoPiel === "mixta",
    efectos: () => [
      { tipo: "anadir-paso", paso: hidratante(["acido-hialuronico", "niacinamida", "zinc"]) },
      { tipo: "anadir-paso", paso: limpiador(["zinc", "niacinamida"]) },
    ],
    justificacion:
      "En piel grasa conviene un limpiador que retire el exceso de sebo sin resecar, y no saltarse la hidratante: no reduce la grasa. Basta con una textura ligera (gel o fluido). Dos ensayos pequeños lo apoyan: un limpiador suave retiró bien la grasa sin resecar, y una hidratante ligera pensada para piel grasa la hidrató y redujo el sebo. La niacinamida y el zinc pueden ayudar con el brillo, aunque hay menos pruebas.",
    evidencia: "moderada",
    referencias: [REF.limpiadorGrasa2014, REF.hidratanteGrasa2023],
  },
  {
    id: "R07",
    nombre: "Piel sensible: sin perfume y pocos productos",
    orden: 20,
    aplica: (p) => p.tipoPiel === "sensible",
    efectos: () => [
      { tipo: "requisito", requisito: "sin-fragancia", categorias: "todas" },
      { tipo: "anadir-paso", paso: hidratante(["ceramidas", "pantenol", "escualano", "niacinamida"]) },
      {
        tipo: "aviso",
        nivel: "info",
        mensaje:
          "Introduce los productos de uno en uno y pruébalos antes 2-3 días en una zona pequeña (por ejemplo, detrás de la oreja).",
      },
    ],
    justificacion:
      "Los perfumes son una de las causas más frecuentes de alergia de contacto en cosmética. En piel sensible conviene evitarlos y usar pocas fórmulas sencillas, para que sea fácil saber qué sienta mal si algo falla.",
    evidencia: "moderada",
    referencias: [REF.johansen2003],
  },

  /* --- Según los problemas ----------------------------------------- */
  {
    id: "R08",
    nombre: "Acné: tratamiento antiimperfecciones",
    orden: 30,
    aplica: (p) => tieneProblema(p, "acne"),
    efectos: () => [
      {
        tipo: "anadir-paso",
        paso: {
          id: "tratamiento-acne",
          categoria: "tratamiento",
          momentos: ["noche"],
          titulo: "Tratamiento antiimperfecciones",
          instrucciones:
            "Aplica una capa fina en toda la zona con granos (no solo encima de cada grano), sobre la piel limpia y seca. Los resultados se ven a partir de 6-8 semanas.",
          ingredientesRequeridos: ["acido-salicilico", "niacinamida", "acido-azelaico"],
          ingredientesPreferidos: ["acido-salicilico", "niacinamida", "zinc"],
          frecuencia: { tipo: "diaria" },
          esencial: false,
          prioridad: PRIORIDAD.tratamientoAcne,
        },
      },
      { tipo: "anadir-paso", paso: limpiador(["acido-salicilico", "niacinamida"]) },
      {
        tipo: "aviso",
        nivel: "info",
        mensaje:
          "El peróxido de benzoilo es de los tratamientos con más evidencia contra el acné. En España se vende en farmacia como medicamento: pregunta a tu farmacéutico. El adapaleno necesita receta.",
      },
      {
        tipo: "aviso",
        nivel: "importante",
        mensaje:
          "Si tienes granos profundos y dolorosos, cicatrices, o el acné te afecta al ánimo, consulta con tu médico o dermatólogo: hay tratamientos con receta muy eficaces.",
      },
    ],
    justificacion:
      "Las guías de la Academia Americana de Dermatología (2024) recomiendan el ácido salicílico y el ácido azelaico como opciones tópicas para el acné, y combinar ingredientes que actúen de formas distintas. La niacinamida también se usa, aunque su evidencia es más limitada.",
    evidencia: "alta",
    referencias: [REF.reynolds2024, REF.liu2020],
  },
  {
    id: "R09",
    nombre: "Ácido azelaico para rojeces, manchas o acné con piel sensible",
    orden: 31,
    aplica: (p) =>
      tieneProblema(p, "rojeces") ||
      tieneProblema(p, "manchas") ||
      (tieneProblema(p, "acne") && p.tipoPiel === "sensible"),
    efectos: (p) => {
      const conAcne = tieneProblema(p, "acne");
      return [
        // Con acné, el azelaico sustituye al tratamiento general: cubre ambos problemas con un solo producto.
        ...(conAcne ? [{ tipo: "quitar-paso" as const, id: "tratamiento-acne" }] : []),
        {
          tipo: "anadir-paso" as const,
          paso: {
            ...PASO_AZELAICO,
            prioridad: conAcne ? PRIORIDAD.tratamientoAcne : PRIORIDAD.azelaico,
            ingredientesPreferidos: conAcne ? (["acido-salicilico"] as const) : [],
          },
        },
      ];
    },
    justificacion:
      "Una revisión sistemática de 43 ensayos clínicos concluyó que el ácido azelaico es más eficaz que el placebo en rosácea (rojeces), acné y melasma (manchas), con pocos efectos adversos. Por eso es una buena opción cuando hay varios de estos problemas a la vez o la piel es sensible.",
    evidencia: "alta",
    referencias: [REF.king2023, REF.schaller2020],
  },
  {
    id: "R10",
    nombre: "Retinoide de noche contra las arrugas",
    orden: 32,
    aplica: (p) =>
      edadMinima(p.edad) >= 25 && (tieneProblema(p, "arrugas") || tieneObjetivo(p, "prevenir-envejecimiento")),
    efectos: (p) => [
      {
        tipo: "anadir-paso",
        paso: {
          id: "retinoide",
          categoria: "serum",
          momentos: ["noche"],
          titulo: "Sérum con retinol",
          instrucciones:
            "Empieza 2 noches por semana sobre la piel seca. Si a las 2-3 semanas no hay irritación, pasa a noches alternas y después a diario. Es normal algo de tirantez o descamación al principio. Por la mañana, protector solar sin falta.",
          ingredientesRequeridos: ["retinoide"],
          ingredientesPreferidos: ["niacinamida", "ceramidas"],
          frecuencia: { tipo: "semanal", veces: 2 },
          esencial: false,
          prioridad: tieneProblema(p, "arrugas") ? PRIORIDAD.azelaico : PRIORIDAD.retinoide,
        },
      },
    ],
    justificacion:
      "Los retinoides son los ingredientes cosméticos con más evidencia contra las arrugas. En un ensayo aleatorizado, el retinol al 0,4% mejoró de forma significativa las arrugas finas frente al placebo tras 24 semanas y aumentó la producción de colágeno.",
    evidencia: "moderada",
    referencias: [REF.kafi2007],
  },
  {
    id: "R11",
    nombre: "Vitamina C por la mañana para manchas y luminosidad",
    orden: 33,
    aplica: (p) => tieneProblema(p, "manchas") || tieneObjetivo(p, "luminosidad"),
    efectos: () => [
      {
        tipo: "anadir-paso",
        paso: {
          id: "vitamina-c",
          categoria: "serum",
          momentos: ["manana"],
          titulo: "Sérum de vitamina C",
          instrucciones: "Por la mañana, después de limpiar y antes de la crema y el protector solar. 3-4 gotas son suficientes.",
          ingredientesRequeridos: ["vitamina-c"],
          ingredientesPreferidos: ["niacinamida"],
          frecuencia: { tipo: "diaria" },
          esencial: false,
          prioridad: PRIORIDAD.vitaminaC,
        },
      },
    ],
    justificacion:
      "La vitamina C es un antioxidante que reduce la formación de melanina (manchas) y complementa la protección solar frente al daño oxidativo. Su eficacia depende mucho de la fórmula y la evidencia clínica todavía es limitada.",
    evidencia: "moderada",
    referencias: [REF.alNiaimi2017],
  },
  {
    id: "R12",
    nombre: "Manchas: protector solar reforzado",
    orden: 34,
    aplica: (p) => tieneProblema(p, "manchas"),
    efectos: () => [
      { tipo: "anadir-paso", paso: fotoprotector(["despigmentante", "niacinamida"]) },
      {
        tipo: "aviso",
        nivel: "info",
        mensaje:
          "Con manchas, el protector solar es el paso más importante: sin él, ningún tratamiento funciona. Reaplícalo durante el día. Si tienes melasma, los protectores con color protegen también de la luz visible.",
      },
    ],
    justificacion:
      "Las manchas empeoran con cualquier exposición al sol. En un ensayo con pacientes con melasma, un protector con color (con óxidos de hierro, que filtran también la luz visible) mejoró más los resultados que uno solo frente a rayos UV. Los protectores con niacinamida añaden un efecto antimanchas.",
    evidencia: "alta",
    referencias: [REF.castanedo2014, REF.hakozaki2002],
  },
  {
    id: "R13",
    nombre: "Rojeces: calmar y no irritar",
    orden: 35,
    aplica: (p) => tieneProblema(p, "rojeces") || tieneObjetivo(p, "calmar-piel"),
    efectos: () => [
      { tipo: "requisito", requisito: "sin-fragancia", categorias: "todas" },
      { tipo: "excluir-ingredientes", ingredientes: ["aha"] },
      { tipo: "anadir-paso", paso: hidratante(["niacinamida", "pantenol", "centella", "ceramidas"]) },
      {
        tipo: "aviso",
        nivel: "info",
        mensaje:
          "Evita el agua muy caliente, los exfoliantes con gránulos y el alcohol en los productos. Si las rojeces son persistentes, con granitos o venitas visibles, puede ser rosácea: consulta con tu médico.",
      },
    ],
    justificacion:
      "El consenso internacional sobre rosácea recomienda cuidar la piel con productos suaves y evitar desencadenantes e irritantes. Los exfoliantes ácidos y los perfumes suelen empeorar las rojeces.",
    evidencia: "moderada",
    referencias: [REF.schaller2020],
  },
  {
    id: "R14",
    nombre: "Deshidratación: sérum hidratante",
    orden: 36,
    aplica: (p) => tieneProblema(p, "deshidratacion"),
    efectos: () => [
      {
        tipo: "anadir-paso",
        paso: {
          id: "serum-hidratante",
          categoria: "serum",
          momentos: ["manana", "noche"],
          titulo: "Sérum hidratante",
          instrucciones: "Sobre la piel aún un poco húmeda, antes de la crema. Ayuda a que la piel se note más jugosa.",
          ingredientesRequeridos: ["acido-hialuronico"],
          ingredientesPreferidos: ["acido-hialuronico"],
          frecuencia: { tipo: "diaria" },
          esencial: false,
          prioridad: PRIORIDAD.serumHidratante,
        },
      },
    ],
    justificacion:
      "Los humectantes como el ácido hialurónico y la glicerina atraen agua hacia la capa más externa de la piel. Combinados con una crema que la retenga, mejoran la hidratación.",
    evidencia: "moderada",
    referencias: [REF.purnamawati2017],
  },
  {
    id: "R15",
    nombre: "Poros y brillos: ácido salicílico en la limpieza",
    orden: 37,
    aplica: (p) => tieneProblema(p, "poros") || tieneObjetivo(p, "controlar-brillos"),
    efectos: () => [{ tipo: "anadir-paso", paso: limpiador(["acido-salicilico", "niacinamida", "zinc"]) }],
    justificacion:
      "El ácido salicílico es soluble en grasa, así que penetra en el poro y lo desobstruye; por eso se usa contra puntos negros y poros dilatados. En un limpiador actúa de forma suave y apta para el uso diario.",
    evidencia: "moderada",
    referencias: [REF.arif2015],
  },
  {
    id: "R16",
    nombre: "Textura apagada: exfoliante AHA 1-2 noches por semana",
    orden: 38,
    aplica: (p) => (tieneProblema(p, "textura") || tieneObjetivo(p, "luminosidad")) && !esPielSensible(p),
    efectos: () => [
      {
        tipo: "anadir-paso",
        paso: {
          id: "exfoliante-aha",
          categoria: "exfoliante",
          momentos: ["noche"],
          titulo: "Exfoliante con AHA",
          instrucciones:
            "1-2 noches por semana sobre la piel limpia y seca, y después la crema. Esas noches no uses otros tratamientos. Al día siguiente, protector solar sin falta.",
          ingredientesRequeridos: ["aha"],
          ingredientesPreferidos: [],
          frecuencia: { tipo: "semanal", veces: 2 },
          esencial: false,
          prioridad: PRIORIDAD.aha,
        },
      },
    ],
    justificacion:
      "Los alfa-hidroxiácidos (glicólico, láctico) aflojan la unión entre las células muertas de la superficie, de modo que la piel queda más lisa y luminosa. Su efecto e irritación dependen de la concentración, por eso se usan pocas veces por semana.",
    evidencia: "moderada",
    referencias: [REF.tang2018],
  },

  /* --- Combinaciones ----------------------------------------------- */
  {
    id: "R17",
    nombre: "No mezclar activos fuertes la misma noche",
    orden: 80,
    aplica: (_p, r) => combinaRetinoide(r.pasos),
    efectos: (_p, r) => [
      ...(tienePaso(r, "exfoliante-aha")
        ? [
            {
              tipo: "modificar-paso" as const,
              id: "exfoliante-aha",
              cambios: {
                instrucciones:
                  "1 noche por semana, nunca la misma noche que el retinol: alterna las noches. Después, la crema. Al día siguiente, protector solar sin falta.",
                frecuencia: { tipo: "semanal" as const, veces: 1 },
              },
            },
          ]
        : []),
        // El azelaico y el tratamiento antiacné se toleran bien por la mañana: se mueven allí y la noche queda para el retinoide.
      ...(["acido-azelaico", "tratamiento-acne"] as const)
        .filter((id) => tienePaso(r, id))
        .map((id) => ({ tipo: "modificar-paso" as const, id, cambios: { momentos: ["manana" as const] } })),
      {
        tipo: "aviso",
        nivel: "info",
        mensaje:
          "Hemos repartido tus tratamientos entre la mañana y la noche para que el retinol no coincida con otros activos que pueden irritar.",
        siRutinaFinal: combinaRetinoide,
      },
    ],
    justificacion:
      "Retinoides, exfoliantes ácidos y otros activos irritan más si se acumulan en la misma aplicación. Repartirlos entre mañana y noche, o en noches alternas, mantiene sus beneficios con menos irritación. En un ensayo, usar una loción con ácido glicólico por la mañana y un retinoide por la noche se toleró bien.",
    evidencia: "consenso",
    referencias: [REF.retinoideGlicolico1999],
  },

  /* --- Seguridad (siempre al final) -------------------------------- */
  {
    id: "R18",
    nombre: "Embarazo o lactancia: sin retinoides",
    orden: 90,
    aplica: (p) => p.embarazoOLactancia,
    efectos: (p) => [
      { tipo: "excluir-ingredientes", ingredientes: ["retinoide"] },
      ...(tieneProblema(p, "acne")
        ? [
            { tipo: "quitar-paso" as const, id: "tratamiento-acne" },
            { tipo: "anadir-paso" as const, paso: { ...PASO_AZELAICO, prioridad: PRIORIDAD.tratamientoAcne } },
          ]
        : []),
      {
        tipo: "aviso",
        nivel: "importante",
        mensaje:
          "Durante el embarazo y la lactancia hemos quitado los retinoides (incluido el retinol). El ácido azelaico y la niacinamida se consideran opciones seguras. Comenta cualquier tratamiento con tu médico o matrona.",
      },
    ],
    justificacion:
      "La mayoría de los cosméticos actúan solo en la piel y apenas pasan a la sangre, pero los retinoides tópicos tienen datos de seguridad controvertidos en el embarazo. Por precaución, se evitan y se sustituyen por alternativas más seguras como el ácido azelaico.",
    evidencia: "moderada",
    referencias: [REF.bozzo2011],
  },
  {
    id: "R19",
    nombre: "Isotretinoína oral: solo cuidados básicos",
    orden: 91,
    aplica: (p) => p.isotretinoinaOral,
    efectos: () => [
      { tipo: "excluir-ingredientes", ingredientes: ["retinoide", "aha", "acido-salicilico", "acido-azelaico", "vitamina-c"] },
      { tipo: "quitar-paso", id: "tratamiento-acne" },
      { tipo: "requisito", requisito: "sin-fragancia", categorias: "todas" },
      { tipo: "anadir-paso", paso: hidratante(["ceramidas", "pantenol", "escualano"]) },
      { tipo: "anadir-paso", paso: limpiador(["ceramidas", "glicerina"]) },
      {
        tipo: "aviso",
        nivel: "importante",
        mensaje:
          "La isotretinoína ya trata el acné y reseca mucho la piel: no añadas exfoliantes ni otros tratamientos sin hablarlo con tu dermatólogo. El protector solar es imprescindible, porque aumenta la sensibilidad al sol.",
      },
    ],
    justificacion:
      "Durante el tratamiento con isotretinoína oral la piel se vuelve muy seca y frágil. Lo indicado es una limpieza muy suave, hidratación reparadora y protección solar, sin activos que irriten más.",
    evidencia: "consenso",
    referencias: [REF.reynolds2024],
  },
  {
    id: "R20",
    nombre: "Menores de 18: rutina básica",
    orden: 92,
    aplica: (p) => p.edad === "menor-18",
    efectos: () => [
      { tipo: "excluir-ingredientes", ingredientes: ["retinoide", "aha"] },
      {
        tipo: "aviso",
        nivel: "importante",
        mensaje:
          "A tu edad basta con limpiar, hidratar y protegerte del sol. Si tienes acné que no mejora, coméntalo con tu médico de familia o pediatra.",
      },
    ],
    justificacion:
      "La piel joven no necesita activos antiedad. Una rutina sencilla evita irritaciones innecesarias; el acné moderado o intenso en adolescentes debe valorarlo un profesional.",
    evidencia: "consenso",
    referencias: [REF.reynolds2024],
  },
  {
    id: "R21",
    nombre: "Introducir los activos poco a poco",
    orden: 100,
    aplica: (p, r) => r.pasos.filter(esPasoActivo).length > limiteActivos(p),
    efectos: (p, r) => {
      const activos = r.pasos.filter(esPasoActivo).sort((a, b) => a.prioridad - b.prioridad);
      const pospuestos = activos.slice(limiteActivos(p)).map((paso) => paso.id);
      return [
        { tipo: "posponer-pasos", ids: pospuestos },
        {
          tipo: "aviso",
          nivel: "info",
          mensaje:
            "Empieza solo con los tratamientos de tu rutina. Cuando tu piel se haya acostumbrado (2-4 semanas), puedes añadir los que te proponemos para más adelante, de uno en uno.",
        },
      ];
    },
    justificacion:
      "Introducir varios activos a la vez aumenta el riesgo de irritación y hace imposible saber cuál es el responsable si algo sienta mal. Añadir uno cada 2-4 semanas da tiempo a la piel a adaptarse. Con los retinoides hay ensayos: empezar en noches alternas o acompañarlos de una hidratante redujo la irritación, y las noches alternas del primer mes no restaron eficacia. Añadirlos de uno en uno es práctica habitual, sin ensayos propios.",
    evidencia: "moderada",
    referencias: [REF.pautasAdapaleno2018, REF.hidratanteAdapaleno2013],
  },
];
