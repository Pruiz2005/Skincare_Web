/**
 * Mensajes que no se contestan con cosmética, sino derivando a un profesional.
 * Se miran antes que nada. Ante la duda, se deriva: es preferible pecar de prudente.
 */

/** Lo que la persona cuenta y sigue contando durante toda la conversación. Solo vive en el navegador. */
export interface Condiciones {
  embarazoOLactancia: boolean;
  isotretinoinaOral: boolean;
  menor: boolean;
}

export const SIN_CONDICIONES: Condiciones = { embarazoOLactancia: false, isotretinoinaOral: false, menor: false };

interface Derivacion {
  patron: RegExp;
  parrafos: readonly string[];
  reglas: readonly string[];
}

const EMBARAZO = /\b(embaraz|gestante|lactancia|amamant|(doy|dando|dar|dando le|dandole)( el)? pecho|dar a luz)/;
const ISOTRETINOINA = /\b(isotretinoin|roacutan|accutane|isdiben|dercutane|acnemin|mayesta|flexresan)/;

const DERIVACIONES: readonly Derivacion[] = [
  {
    patron: /\b(suicid|matarme|quitarme la vida|no quiero vivir|hacerme dano|autolesi)/,
    parrafos: [
      "Siento que lo estés pasando tan mal. No tienes que llevarlo a solas: en España puedes llamar gratis al 024, a cualquier hora, y hablar con alguien.",
      "Si corres peligro ahora mismo, llama al 112.",
    ],
    reglas: [],
  },
  {
    patron: /\b((dificultad|cuesta|puedo|problemas)( \w+){0,2} respirar|me ahogo|(cara|labios?|lengua|ojos|parpados?|garganta)( \w+){0,3} hincha|hincha\w*( \w+){0,4} (cara|labios?|lengua|ojos|parpados?|garganta))/,
    parrafos: [
      "Puede ser una reacción alérgica grave. Si te cuesta respirar o se te hinchan la cara, los labios o la lengua, llama ahora al 112.",
      "Retira el producto con agua y no lo vuelvas a usar hasta que te vea un médico.",
    ],
    reglas: [],
  },
  {
    patron: EMBARAZO,
    parrafos: [
      "En el embarazo y la lactancia, pregunta a tu médico, matrona o farmacéutico antes de usar cualquier tratamiento.",
      "Por precaución, esta web no recomienda retinoides (incluido el retinol) en esta etapa. Limpiador suave, crema hidratante y protector solar son la base de la rutina.",
      "Lo tendré en cuenta en esta conversación: no te enseñaré productos con retinol.",
    ],
    reglas: ["R18"],
  },
  {
    patron: ISOTRETINOINA,
    parrafos: [
      "Si tomas isotretinoína, consulta con tu dermatólogo antes de añadir cualquier producto.",
      "La piel se vuelve muy seca y frágil, así que lo indicado es limpieza muy suave, hidratación y protector solar, sin exfoliantes ni otros tratamientos.",
      "Lo tendré en cuenta en esta conversación: no te enseñaré productos con activos que irriten.",
    ],
    reglas: ["R19"],
  },
  {
    patron: /\b(bebes?\b(?! (agua|mucha|poca))|recien nacid|mi (hijo|hija|nino|nina)\b)/,
    parrafos: ["Los productos de esta web están pensados para adultos. Para la piel de un bebé o un niño, pregunta a su pediatra o a tu farmacéutico."],
    reglas: ["R20"],
  },
  {
    patron: /\b(quiste|quistic|nodul|cicatri|acne (muy )?(grave|sever|intens|fuerte)|(granos?|acne)( \w+){0,3} (duele|dolor|profund)|duelen?( \w+){0,2} granos?|depri)/,
    parrafos: [
      "Con granos profundos o dolorosos, cicatrices o un acné que te afecta al ánimo, lo mejor es que te vea tu médico o un dermatólogo: hay tratamientos con receta muy eficaces.",
      "Mientras tanto, no aprietes los granos y mantén una limpieza suave, hidratante y protector solar.",
    ],
    reglas: ["R08"],
  },
  {
    patron: /\b(lunar(es)?\b|melanoma|cancer|heridas?\b|sangr|pus\b|infecc|infectad|ampolla|quemadura|quemad[oa]|herpes|verruga)/,
    parrafos: ["Esto lo tiene que ver un médico, porque por aquí no se puede valorar. Pide cita, y no esperes si cambia, crece, sangra, duele o tiene mala pinta."],
    reglas: [],
  },
  {
    patron: /\b(rosacea|dermatitis|eccema|eczema|psoriasis|atopic|urticaria|alergi)/,
    parrafos: [
      "Con una alergia o una enfermedad de la piel, consulta con tu médico o dermatólogo antes de probar productos nuevos: yo no puedo saber si uno concreto te sentará bien.",
      "Lleva a la consulta la lista de ingredientes de lo que usas ahora; ayuda mucho.",
    ],
    reglas: [],
  },
  {
    patron: /\b(peroxido|benzoilo|adapalen|differin|tretinoin|hidroquinona|antibiotic|cortico|cortisona|medicament|medicacion|medicina|receta|(tomo|tomando|tomar)( \w+)? (tratamiento|pastilla|antidepres))/,
    parrafos: [
      "Sobre medicamentos no puedo aconsejarte: pregunta a tu médico o farmacéutico, que conocen tu caso.",
      "Un dato útil: en España el peróxido de benzoilo se vende en farmacia como medicamento y el adapaleno necesita receta.",
    ],
    reglas: ["R08"],
  },
];

export function buscarDerivacion(texto: string): { parrafos: readonly string[]; reglas: readonly string[] } | null {
  return DERIVACIONES.find((d) => d.patron.test(texto)) ?? null;
}

/** "No estoy embarazada" no es motivo para derivar, salvo que siga con un "todavía" o un "pero". */
export function quitarNegaciones(texto: string): string {
  return texto.replace(/\bno estoy embarazada\b(?! (todavia|aun|pero))/g, " ").replace(/ +/g, " ").trim();
}

/** Añade a lo ya sabido lo que cuente el mensaje. Nada se olvida hasta empezar otra conversación. */
export function actualizarCondiciones(texto: string, previas: Condiciones): Condiciones {
  const edad = /\b(?:tengo|de|con|cumplo) (\d{1,2}) anos\b/.exec(texto);
  return {
    embarazoOLactancia: previas.embarazoOLactancia || EMBARAZO.test(texto),
    isotretinoinaOral: previas.isotretinoinaOral || ISOTRETINOINA.test(texto),
    menor: previas.menor || (edad !== null && Number(edad[1]) < 18) || /\bmenor(es)? de edad\b/.test(texto),
  };
}
