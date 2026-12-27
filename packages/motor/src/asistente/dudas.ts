import type { Ingrediente } from "@skincare/contrato";

/**
 * Dudas frecuentes con respuesta escrita a mano. Lo que dicen sale de las reglas citadas en
 * `reglas`; si no hay ninguna, la interfaz avisa de que es un consejo general sin estudio enlazado.
 */
export interface Duda {
  id: string;
  /** La pregunta tal como se ofrece en los botones. */
  pregunta: string;
  /** Tienen que aparecer todos. Con varias dudas posibles, gana la que pide más. */
  patrones: readonly RegExp[];
  parrafos: readonly string[];
  reglas: readonly string[];
  /** Va antes que las demás y se responde aunque no sea una pregunta: "me pica la cara". */
  siempre?: true;
  /** Mensajes para seguir la conversación. */
  sugerencias: readonly string[];
}

/** Activos que irritan si se acumulan (regla R17). */
export const IRRITAN: readonly Ingrediente[] = ["retinoide", "aha", "acido-salicilico", "acido-azelaico"];

const NECESITA = /\b(necesit|hace falta|falta|obligatori|imprescindible|saltar|importante|sirve|por que|tengo que|hay que|debo)/;

export const DUDAS: readonly Duda[] = [
  {
    id: "orden",
    pregunta: "¿En qué orden me pongo los productos?",
    patrones: [/\b(orden|primero|antes o despues|que va antes)\b/],
    parrafos: [
      "Por la mañana: limpiador, sérum o tratamiento, hidratante y, siempre al final, protector solar.",
      "Por la noche: desmaquillante si llevas maquillaje, limpiador, sérum o tratamiento, e hidratante.",
    ],
    reglas: ["R01", "R02", "R03", "R04"],
    sugerencias: ["¿Cuál es la rutina mínima?", "¿Puedo usar retinol y vitamina C?"],
  },
  {
    id: "rutina-minima",
    pregunta: "¿Cuál es la rutina mínima?",
    patrones: [/\brutina\b/, /\b(minima|basica|sencilla|simple|empezar|principiante|corta)\b/],
    parrafos: ["Con tres productos basta: un limpiador suave, una crema hidratante y un protector solar por la mañana.", "Lo demás es opcional y depende de lo que quieras mejorar."],
    reglas: ["R01", "R02", "R04"],
    sugerencias: ["Limpiador por menos de 10 €", "Hidratante por menos de 15 €", "Protector solar barato"],
  },
  {
    id: "solar-a-diario",
    pregunta: "¿Hace falta protector solar en invierno?",
    patrones: [/\b(solar|spf|protector|fotoprotector)\b/, /\b(invierno|nublado|nubes|casa|diario|todos los dias|siempre|necesit|hace falta|por que|importante|lluvia)/],
    parrafos: ["Sí: póntelo todas las mañanas, también en invierno o si está nublado. El sol es la principal causa de las manchas y del envejecimiento visible de la piel."],
    reglas: ["R01"],
    sugerencias: ["¿Cuánto protector solar me pongo?", "Protector solar para piel grasa"],
  },
  {
    id: "solar-cantidad",
    pregunta: "¿Cuánto protector solar me pongo?",
    patrones: [/\b(solar|spf|protector|fotoprotector)\b/, /\b(cuant[oa]s?|cantidad|reaplic|cada cuanto|dos dedos)/],
    parrafos: ["Unos dos dedos de producto para cara y cuello, como último paso de la mañana. Vuelve a aplicarlo cada 2-3 horas si estás al aire libre."],
    reglas: ["R01"],
    sugerencias: ["Protector solar para piel sensible"],
  },
  {
    id: "retinol-empezar",
    pregunta: "¿Cómo empiezo con el retinol?",
    patrones: [/\bretino/, /\b(empez|empiez|empie|como|cada cuanto|cuantas veces|frecuencia|introduc|primera vez|cuando)/],
    parrafos: [
      "Empieza con 2 noches por semana, sobre la piel seca. Si a las 2-3 semanas no hay irritación, pasa a noches alternas y después a diario.",
      "Es normal notar algo de tirantez o descamación al principio. Por la mañana, protector solar sin falta.",
      "No lo uses si estás embarazada o dando el pecho.",
    ],
    reglas: ["R10", "R18"],
    sugerencias: ["Sérum con retinol", "¿Puedo usar retinol y vitamina C?"],
  },
  {
    id: "exfoliar-frecuencia",
    pregunta: "¿Cada cuánto me exfolio?",
    patrones: [/\b(exfoli|peeling|aha|glicolic|lactic)/, /\b(cada cuanto|cuant[oa]s? veces|frecuencia|a diario|todos los dias|como|cuando)/],
    parrafos: ["Con un exfoliante de AHA (glicólico o láctico), 1 o 2 noches por semana, sin otros tratamientos esa misma noche. Al día siguiente, protector solar sin falta.", "Si tu piel es sensible o tiene rojeces, mejor evítalos."],
    reglas: ["R16", "R13"],
    sugerencias: ["Exfoliante para piel normal"],
  },
  {
    id: "grasa-hidratante",
    pregunta: "Tengo la piel grasa, ¿necesito hidratante?",
    patrones: [/\bgras[ao]/, /\b(hidrat|crema)/, NECESITA],
    parrafos: ["Sí. Saltarte la hidratante no reduce la grasa. Elige una textura ligera, en gel o fluido; la niacinamida y el zinc ayudan con los brillos."],
    reglas: ["R06", "R04"],
    sugerencias: ["Hidratante para piel grasa"],
  },
  {
    id: "doble-limpieza",
    pregunta: "¿Tengo que hacer doble limpieza?",
    patrones: [/\b(doble limpieza|dos limpiezas|limpiar\w* dos veces|desmaquill\w*( \w+){0,4} limpi)/],
    parrafos: ["Solo si llevas maquillaje o un protector solar resistente al agua: primero agua micelar o aceite y después tu limpiador. Si no, por la noche basta con el limpiador."],
    reglas: ["R03"],
    sugerencias: ["Desmaquillante sin perfume"],
  },
  {
    id: "limpiar-manana",
    pregunta: "¿Me lavo la cara por la mañana?",
    patrones: [/\b(lav|limpi)/, /\b(por la manana|al levantarme|cuantas veces|dos veces)\b/],
    parrafos: ["Sí, con un limpiador suave por la mañana y por la noche. Si tu piel es seca o sensible, por la mañana te basta con agua."],
    reglas: ["R02"],
    sugerencias: ["Limpiador para piel seca", "¿Tengo que hacer doble limpieza?"],
  },
  {
    id: "piel-seca",
    pregunta: "¿Cómo cuido la piel seca?",
    patrones: [/\b(piel|cara|cutis)\b/, /\bseca\b/, /\b(como|cuid|que hago|mejor)/],
    parrafos: ["Busca cremas con ceramidas, glicerina, urea o escualano, que ayudan a recuperar la barrera de la piel, y un limpiador en crema que no la reseque más."],
    reglas: ["R05"],
    sugerencias: ["Hidratante con ceramidas", "Limpiador para piel seca"],
  },
  {
    id: "piel-sensible",
    pregunta: "¿Cómo cuido la piel sensible?",
    patrones: [/\bsensible/, /\b(como|cuid|que hago|perfume|evit)/],
    parrafos: ["Pocos productos, sencillos y sin perfume. Pruébalos antes 2-3 días en una zona pequeña, por ejemplo detrás de la oreja, y añádelos de uno en uno."],
    reglas: ["R07"],
    sugerencias: ["Hidratante para piel sensible", "Limpiador para piel sensible"],
  },
  {
    id: "granos",
    pregunta: "¿Qué hago con los granos?",
    patrones: [/\b(acne|grano|granit|espinilla)/, /\b(como|que hago|que uso|quit|elimin|mejor|bueno|va bien|funciona)/],
    parrafos: [
      "El ácido salicílico y el ácido azelaico son opciones recomendadas para el acné leve. La niacinamida también se usa, aunque con menos evidencia.",
      "Aplícalos en toda la zona, no solo encima de cada grano, y ten paciencia: los resultados se ven a partir de 6-8 semanas.",
      "Si son profundos, duelen o dejan cicatriz, consulta con tu médico.",
    ],
    reglas: ["R08"],
    sugerencias: ["Tratamiento para los granos", "Limpiador con ácido salicílico"],
  },
  {
    id: "manchas",
    pregunta: "¿Cómo mejoro las manchas?",
    patrones: [/mancha/, /\b(como|que hago|que uso|quit|elimin|mejor|bueno|va bien|funciona|aclar)/],
    parrafos: ["Lo más importante es el protector solar a diario: sin él, ningún tratamiento funciona. Además pueden ayudar la vitamina C por la mañana y el ácido azelaico por la noche.", "Si una mancha es nueva, cambia de forma o de color, o sangra, que la vea un médico."],
    reglas: ["R12", "R11", "R09"],
    sugerencias: ["Protector solar para manchas", "Sérum de vitamina C"],
  },
  {
    id: "rojeces",
    pregunta: "¿Qué hago con las rojeces?",
    patrones: [/\b(rojec|enrojec|piel roja|cara roja)/, /\b(como|que hago|que uso|quit|calm|mejor|bueno|va bien|evit)/],
    parrafos: ["Usa productos suaves y sin perfume, y evita el agua muy caliente, los exfoliantes con gránulos y el alcohol en los productos. El ácido azelaico y la niacinamida pueden ayudar.", "Si no se van, o hay granitos o venitas visibles, puede ser rosácea: consulta con tu médico."],
    reglas: ["R13", "R09"],
    sugerencias: ["Hidratante para rojeces"],
  },
  {
    id: "arrugas",
    pregunta: "¿Qué funciona contra las arrugas?",
    patrones: [/(arruga|antiedad|envejec)/, /\b(como|que hago|que uso|funciona|prevenir|evit|mejor|bueno|va bien)/],
    parrafos: ["Protector solar a diario para prevenirlas y, a partir de los 25, un retinoide por la noche: son los ingredientes cosméticos con más evidencia. Los cambios tardan meses."],
    reglas: ["R01", "R10"],
    sugerencias: ["¿Cómo empiezo con el retinol?", "Sérum con retinol"],
  },
  {
    id: "poros",
    pregunta: "¿Qué hago con los poros y los puntos negros?",
    patrones: [/\b(poros?|puntos negros)\b/, /\b(como|que hago|que uso|quit|elimin|cerrar|mejor|bueno|va bien|funciona)/],
    parrafos: ["El ácido salicílico es soluble en grasa: entra en el poro y lo desobstruye. Un limpiador que lo lleve es una forma suave de empezar."],
    reglas: ["R15"],
    sugerencias: ["Limpiador para los poros"],
  },
  {
    id: "deshidratada",
    pregunta: "¿Qué hago si noto la piel deshidratada?",
    patrones: [/\b(deshidrat|tirante)/, /\b(como|que hago|que uso|noto|mejor|diferencia|bueno|va bien)/],
    parrafos: ["Un sérum con ácido hialurónico sobre la piel aún un poco húmeda y, encima, una crema que retenga esa agua."],
    reglas: ["R14"],
    sugerencias: ["Sérum con ácido hialurónico"],
  },
  {
    id: "irritacion",
    pregunta: "Se me ha irritado la piel, ¿qué hago?",
    siempre: true,
    patrones: [/\b(irrita|me quema|me abrasa|pica\b|picor|escuece|escozor|me arde|descama|se me pela|reaccion)/],
    parrafos: [
      "Deja los tratamientos (retinol, ácidos, vitamina C) y quédate unos días con limpiador suave, hidratante y protector solar. Cuando se calme, vuelve a añadirlos de uno en uno.",
      "Si no mejora en unos días, va a más o aparecen ampollas, consulta con tu médico. Si se te hincha la cara o te cuesta respirar, llama al 112.",
    ],
    reglas: ["R21"],
    sugerencias: ["Hidratante para piel sensible", "¿Cómo introduzco productos nuevos?"],
  },
  {
    id: "introducir",
    pregunta: "¿Cómo introduzco productos nuevos?",
    patrones: [/\b(introdu[cz]|anad|incorpor|varios|a la vez|de golpe)/, /\b(product|activo|tratamiento|nuev)/],
    parrafos: ["De uno en uno, dejando 2-4 semanas entre cada tratamiento nuevo. Así tu piel se adapta y, si algo te sienta mal, sabrás qué ha sido."],
    reglas: ["R21"],
    sugerencias: ["¿Cómo empiezo con el retinol?"],
  },
  {
    id: "cuanto-tarda",
    pregunta: "¿Cuánto tardan en verse los resultados?",
    patrones: [/\b(cuanto|cuando)\b/, /\b(tarda|resultado|efecto|se nota|mejor)/],
    parrafos: ["Depende: los tratamientos para los granos, a partir de 6-8 semanas. Con el retinol hablamos de meses: en un ensayo, la mejora de las arrugas finas se midió a las 24 semanas."],
    reglas: ["R08", "R10"],
    sugerencias: ["¿Cómo empiezo con el retinol?"],
  },
  {
    id: "dermatologo",
    pregunta: "¿Cuándo debería ir al dermatólogo?",
    patrones: [/\b(dermatolog|medico)/],
    parrafos: ["Pide cita si tienes granos profundos, dolorosos o que dejan cicatriz, rojeces que no se van, una lesión nueva o que cambia, o cualquier cosa que te preocupe o no mejore.", "Esta web da información general y no sustituye a esa consulta."],
    reglas: [],
    sugerencias: ["¿Qué hago con los granos?"],
  },
];

export function buscarDuda(texto: string): Duda | null {
  const posibles = DUDAS.filter((d) => d.patrones.every((p) => p.test(texto)));
  return posibles.find((d) => d.siempre) ?? posibles.sort((a, b) => b.patrones.length - a.patrones.length)[0] ?? null;
}
