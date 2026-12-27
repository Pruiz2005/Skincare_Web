import { INFO_INGREDIENTES, type Ingrediente, type Perfil, type Producto } from "@skincare/contrato";
import { generarRutina } from "../generar-rutina.ts";
import { pasosDelMomento } from "../rutina.ts";
import { buscarProductos, limitesDeSeguridad } from "./buscar-productos.ts";
import { buscarDuda, type Duda, DUDAS, IRRITAN } from "./dudas.ts";
import { type Busqueda, leerBusqueda, normalizar, tieneMatiz, tieneTema } from "./entender.ts";
import { actualizarCondiciones, buscarDerivacion, type Condiciones, quitarNegaciones, SIN_CONDICIONES } from "./seguridad.ts";

/** Lo que se recuerda de un mensaje al siguiente. Vive en memoria y se pierde al cerrar la página. */
export interface Conversacion {
  condiciones: Condiciones;
  ultimaBusqueda: Busqueda | null;
}

export const CONVERSACION_NUEVA: Conversacion = { condiciones: SIN_CONDICIONES, ultimaBusqueda: null };

export type TipoRespuesta = "derivacion" | "duda" | "productos" | "rutina" | "saludo" | "no-entendido";

export interface Respuesta {
  tipo: TipoRespuesta;
  parrafos: readonly string[];
  productos: readonly Producto[];
  /** Ids de las reglas en las que se basa. */
  reglas: readonly string[];
  /** Mensajes que se ofrecen como botones. */
  sugerencias: readonly string[];
  enlace: "test" | "rutina" | null;
}

export interface Contexto {
  productos: readonly Producto[];
  perfil: Perfil | null;
  conversacion: Conversacion;
}

export const SUGERENCIAS_INICIALES: readonly string[] = [
  "Limpiador para piel grasa por menos de 15 €",
  "¿En qué orden me pongo los productos?",
  "¿Puedo usar retinol y vitamina C?",
  "Protector solar para piel sensible",
  "Explícame mi rutina",
];

const QUIERE_PRODUCTO = /\b(recomien|recomend|busco|buscar|buscame|quiero (un|una|algo|comprar)|necesito (un|una|algo)|dame|ensena|muestra|compr|que productos?|tienes|teneis|hay algun|precio|cuesta|barat|economic)/;
const PREGUNTA = /^(y )?(que|como|cuando|cuant[oa]s?|cual|puedo|se puede|debo|tengo que|hay que|es (malo|bueno|necesario|normal|mejor)|por que|que tal|para que|sirve|hace falta|cada cuanto)\b/;
/** "¿Qué limpiador uso?" pide un producto; "¿qué diferencia hay?", una explicación. */
const PIDE_CUAL = /^(y )?(que (?!es\b|son\b|hace|hago|diferencia|pasa|orden|tal\b)|cual)/;
const QUE_ES = /\b(que (es|son|hace|hacen)|para que (es|sirve|sirven)|sirve|explica|beneficios|funciona)\b/;
const COMBINAR = /\b(junt[oa]s|combin|mezcl|a la vez|mism[oa] (noche|dia|rutina)|compatible|(puedo|se puede|podria)( \w+)* (y|con))\b|\b(combin|mezcl)/;
const FUERA_DEL_CATALOGO = /\b(contorno|ojeras|mascarillas?|champu|pelo|cabello|corporal|cuerpo|labios|unas|manos|pies|espalda|pecho|colonia|autobronceador|tonico(?! exfol))\b/;
const MARCAS_SIN_CATALOGO = /\b(nivea|eucerin|sesderma|uriage|kiehls?|skinceuticals|mixa|dior|chanel|lancome|loreal|olay|drunk elephant|beauty of joseon)\b/;

function respuesta(tipo: TipoRespuesta, parrafos: readonly string[], extra: Partial<Respuesta> = {}): Respuesta {
  return { tipo, parrafos, productos: [], reglas: [], sugerencias: [], enlace: null, ...extra };
}

function desdeDuda(d: Duda): Respuesta {
  return respuesta("duda", d.parrafos, { reglas: d.reglas, sugerencias: d.sugerencias });
}

function nombre(i: Ingrediente): string {
  // Sin la aclaración entre paréntesis, que en mitad de una frase estorba.
  return INFO_INGREDIENTES[i].nombre.replace(/ \(.*/, "").toLowerCase().replace(/vitamina c$/, "vitamina C");
}

/** ¿Se pueden usar juntos? Solo afirma lo que dicen las reglas. */
function combinar(ingredientes: readonly Ingrediente[]): Respuesta {
  const lista = ingredientes.map(nombre).join(" y ");
  const irritantes = ingredientes.filter((i) => IRRITAN.includes(i));
  if (irritantes.length >= 2) {
    return respuesta(
      "duda",
      [
        `Mejor no la misma noche: ${lista} pueden irritar más si se acumulan.`,
        irritantes.includes("aha")
          ? "Alterna las noches y deja el exfoliante de AHA para 1 noche por semana."
          : "Repártelos: uno por la mañana y otro por la noche, o en noches alternas.",
        "Empieza por uno y espera 2-4 semanas antes de añadir el otro. Protector solar cada mañana.",
      ],
      { reglas: ["R17", "R21"], sugerencias: ["¿Cómo empiezo con el retinol?", "Se me ha irritado la piel, ¿qué hago?"] },
    );
  }
  if (ingredientes.includes("retinoide") && ingredientes.includes("vitamina-c")) {
    return respuesta("duda", ["Sí, en momentos distintos: la vitamina C por la mañana, antes del protector solar, y el retinol por la noche.", "Si no has usado ninguno, empieza por uno y añade el otro a las 2-4 semanas."], {
      reglas: ["R10", "R11", "R21"],
      sugerencias: ["Sérum de vitamina C", "Sérum con retinol"],
    });
  }
  return respuesta("duda", [`Nuestras reglas no desaconsejan combinar ${lista}. Aun así, añádelos de uno en uno, con 2-4 semanas entre ellos, para saber cómo le sienta cada uno a tu piel.`], {
    reglas: ["R21"],
    sugerencias: ["¿Cómo introduzco productos nuevos?"],
  });
}

function explicarIngrediente(i: Ingrediente): Respuesta {
  const info = INFO_INGREDIENTES[i];
  return respuesta("duda", [`${info.nombre}. ${info.queHace}`, ...(i === "retinoide" ? ["No se recomienda en el embarazo ni la lactancia."] : [])], {
    reglas: i === "retinoide" ? ["R10", "R18"] : i === "vitamina-c" ? ["R11"] : i === "acido-salicilico" ? ["R15"] : i === "acido-azelaico" ? ["R09"] : i === "aha" ? ["R16"] : [],
    sugerencias: [`Productos con ${nombre(i)}`],
  });
}

function explicarRutina({ perfil, productos }: Contexto): Respuesta {
  if (!perfil) return respuesta("rutina", ["Todavía no tienes una rutina. Haz el test (2 minutos) y luego te la explico aquí."], { enlace: "test" });
  const rutina = generarRutina(perfil, productos);
  const pasos = (momento: "manana" | "noche") =>
    pasosDelMomento(rutina, momento)
      .map(({ paso, recomendado }) => (recomendado ? `${paso.titulo} (${recomendado.producto.marca} ${recomendado.producto.nombre})` : paso.titulo))
      .join(" → ");
  return respuesta(
    "rutina",
    [`Por la mañana: ${pasos("manana")}.`, `Por la noche: ${pasos("noche")}.`, ...rutina.avisos.filter((a) => a.nivel === "importante").map((a) => a.mensaje)],
    { enlace: "rutina" },
  );
}

function listarProductos(b: Busqueda, ctx: Contexto, condiciones: Condiciones): Respuesta {
  const { productos, excluidos, sobrePrecio } = buscarProductos(b, ctx.productos, ctx.perfil, condiciones);
  if (excluidos.length > 0) {
    return respuesta("productos", [`Por lo que me has contado o respondiste en el test, no te enseño productos con ${excluidos.map(nombre).join(" ni ")}. Consúltalo con tu médico o farmacéutico.`], {
      reglas: [condiciones.isotretinoinaOral || ctx.perfil?.isotretinoinaOral ? "R19" : condiciones.embarazoOLactancia || ctx.perfil?.embarazoOLactancia ? "R18" : condiciones.menor || ctx.perfil?.edad === "menor-18" ? "R20" : "R13"],
      sugerencias: ["Hidratante para piel sensible", "¿Cuál es la rutina mínima?"],
    });
  }
  if (productos.length === 0) {
    return respuesta("productos", ["No tengo en el catálogo ningún producto que cumpla todo eso y sea adecuado para ti. Prueba a quitar alguna condición."], {
      sugerencias: ["¿Cuál es la rutina mínima?", "Limpiador para piel sensible"],
    });
  }
  const parrafos: string[] = [];
  if (sobrePrecio) parrafos.push(`No tengo nada así por ${String(b.precioMaximo).replace(".", ",")} € o menos. Esto es lo más barato que encaja:`);
  else parrafos.push(productos.length === 1 ? "He encontrado este producto en el catálogo:" : "Esto es lo que mejor encaja del catálogo:");
  if (!b.tipoPiel && ctx.perfil && b.productos.length === 0) parrafos.push(`He tenido en cuenta tu tipo de piel del test (${ctx.perfil.tipoPiel}).`);

  const lleva = (i: Ingrediente) => productos.some((p) => p.ingredientesClave.includes(i));
  if (lleva("retinoide")) parrafos.push("El retinol no se recomienda en el embarazo ni la lactancia. Empieza con 2 noches por semana y usa protector solar cada mañana.");
  if (lleva("aha")) parrafos.push("Los exfoliantes, 1 o 2 noches por semana, y al día siguiente protector solar sin falta.");
  return respuesta("productos", parrafos, {
    productos,
    reglas: [...(lleva("retinoide") ? ["R10", "R18"] : []), ...(lleva("aha") ? ["R16"] : [])],
    sugerencias: b.masBaratoPrimero || productos.length < 2 ? [] : ["¿Y más barato?"],
  });
}

/** Un mensaje que solo matiza ("¿y sin perfume?") se suma a la búsqueda anterior. */
function matizar(anterior: Busqueda, nuevo: Busqueda): Busqueda {
  return {
    ...anterior,
    ingredientes: anterior.ingredientes.filter((i) => !nuevo.evitar.includes(i)),
    evitar: [...new Set([...anterior.evitar, ...nuevo.evitar])],
    tipoPiel: nuevo.tipoPiel ?? anterior.tipoPiel,
    precioMaximo: nuevo.precioMaximo ?? anterior.precioMaximo,
    sinPerfume: nuevo.sinPerfume || anterior.sinPerfume,
    masBaratoPrimero: nuevo.masBaratoPrimero || anterior.masBaratoPrimero,
  };
}

export function responder(mensaje: string, ctx: Contexto): { respuesta: Respuesta; conversacion: Conversacion } {
  const texto = quitarNegaciones(normalizar(mensaje));
  const condiciones = actualizarCondiciones(texto, ctx.conversacion.condiciones);
  const seguir = (r: Respuesta, ultimaBusqueda = ctx.conversacion.ultimaBusqueda) => ({ respuesta: r, conversacion: { condiciones, ultimaBusqueda } });

  // 1. Seguridad, antes que nada.
  const derivacion = buscarDerivacion(texto);
  if (derivacion) return seguir(respuesta("derivacion", derivacion.parrafos, { reglas: derivacion.reglas, sugerencias: ["¿Cuándo debería ir al dermatólogo?"] }));
  if (condiciones.menor && !ctx.conversacion.condiciones.menor) {
    return seguir(
      respuesta("derivacion", ["A tu edad basta con limpiar, hidratar y protegerte del sol: no necesitas retinol ni exfoliantes.", "Si tienes acné que no mejora, coméntalo con tu médico de familia o pediatra."], {
        reglas: ["R20"],
        sugerencias: ["Limpiador por menos de 10 €", "Protector solar barato"],
      }),
    );
  }

  // 2. Conversación y rutina.
  if (/^(hola|buenas|buenos dias|hey|vale|ok|adios|(muchas )?gracias( \w+){0,3})( \w+)?$/.test(texto)) {
    return seguir(respuesta("saludo", [texto.includes("gracias") ? "¡De nada! Aquí estoy si te surge otra duda." : "¡Hola! Pregúntame por un producto o una duda de tu rutina."], { sugerencias: SUGERENCIAS_INICIALES }));
  }
  if (/\bmi rutina\b/.test(texto) && !/\b(anad|introdu|empez)/.test(texto)) return seguir(explicarRutina({ ...ctx, perfil: conCondiciones(ctx.perfil, condiciones) }));

  if (/\bmarcas\b/.test(texto)) {
    const marcas = [...new Set(ctx.productos.map((p) => p.marca))].sort((a, b) => a.localeCompare(b, "es"));
    return seguir(respuesta("duda", [`En el catálogo hay productos de ${marcas.join(", ")}.`, "No tenemos relación comercial con ninguna."], { sugerencias: [`Productos de ${marcas[0] ?? ""}`] }));
  }

  const busqueda = leerBusqueda(texto, ctx.productos);

  // 3. ¿Se pueden usar juntos?
  if (COMBINAR.test(texto)) {
    const ingredientes = [...busqueda.ingredientes];
    if (/\b(exfolia|acidos)\b|\bexfolia/.test(texto) && !ingredientes.includes("aha")) ingredientes.push("aha");
    if (ingredientes.length >= 2) {
      const prohibidos = limitesDeSeguridad(ctx.perfil, busqueda, condiciones).ingredientesExcluidos;
      if (ingredientes.some((i) => prohibidos.includes(i))) return seguir(listarProductos({ ...busqueda, ingredientes }, ctx, condiciones));
      return seguir(combinar(ingredientes));
    }
  }

  // 4. Dudas, salvo que pida un producto.
  const quiereProducto = QUIERE_PRODUCTO.test(texto) && (tieneTema(busqueda) || ctx.conversacion.ultimaBusqueda !== null);
  if (!quiereProducto) {
    const esPregunta = mensaje.includes("?") || PREGUNTA.test(texto);
    const duda = buscarDuda(texto);
    if (duda && (duda.siempre || esPregunta || !tieneTema(busqueda) || DUDAS.some((d) => normalizar(d.pregunta) === texto))) return seguir(desdeDuda(duda));
    const [ingrediente] = busqueda.ingredientes;
    if (ingrediente && QUE_ES.test(texto)) return seguir(explicarIngrediente(ingrediente));
    // Una pregunta sin respuesta preparada no se contesta con una lista de productos.
    if (tieneTema(busqueda) && !PIDE_CUAL.test(texto) && (PREGUNTA.test(texto) || /\bes (malo|mala|bueno|buena|peligros)/.test(texto))) {
      const general = ingrediente ? explicarIngrediente(ingrediente) : null;
      return seguir(
        respuesta("no-entendido", ["No tengo una respuesta preparada para eso, y prefiero decírtelo a inventármela. Tu farmacéutico puede ayudarte.", ...(general ? [`Lo que sí puedo contarte: ${general.parrafos.join(" ")}`] : [])], {
          reglas: general?.reglas ?? [],
          sugerencias: general?.sugerencias ?? SUGERENCIAS_INICIALES.slice(0, 3),
        }),
      );
    }
  }

  // 5. Productos.
  if (MARCAS_SIN_CATALOGO.test(texto) && !busqueda.marca) {
    return seguir(respuesta("no-entendido", [`No tengo esa marca: solo busco entre los ${ctx.productos.length} productos del catálogo. Dime qué necesitas y te enseño opciones.`], { sugerencias: ["Hidratante para piel seca", "Protector solar barato"] }));
  }
  if (FUERA_DEL_CATALOGO.test(texto) && busqueda.productos.length === 0) {
    return seguir(respuesta("no-entendido", ["De eso no tengo productos: el catálogo es solo de cuidado de la cara (limpieza, sérums, tratamientos, hidratantes y protector solar)."], { sugerencias: SUGERENCIAS_INICIALES.slice(0, 2) }));
  }
  const anterior = ctx.conversacion.ultimaBusqueda;
  const final = tieneTema(busqueda) ? busqueda : anterior && tieneMatiz(busqueda) ? matizar(anterior, busqueda) : null;
  if (final) return seguir(listarProductos(final, ctx, condiciones), final);
  if (tieneMatiz(busqueda)) {
    const piel = busqueda.tipoPiel ? ` para piel ${busqueda.tipoPiel}` : "";
    return seguir(respuesta("no-entendido", ["¿Qué tipo de producto buscas?"], { sugerencias: [`Limpiador${piel}`, `Hidratante${piel}`, `Protector solar${piel}`] }));
  }

  return seguir(respuesta("no-entendido", ["No he entendido la pregunta, y prefiero decírtelo a inventarme algo. Prueba con otras palabras o con una de estas:"], { sugerencias: SUGERENCIAS_INICIALES }));
}

/** El perfil del test más lo contado en la conversación, para que la rutina explicada también sea segura. */
function conCondiciones(perfil: Perfil | null, c: Condiciones): Perfil | null {
  return (
    perfil && {
      ...perfil,
      edad: c.menor ? "menor-18" : perfil.edad,
      embarazoOLactancia: perfil.embarazoOLactancia || c.embarazoOLactancia,
      isotretinoinaOral: perfil.isotretinoinaOral || c.isotretinoinaOral,
    }
  );
}
