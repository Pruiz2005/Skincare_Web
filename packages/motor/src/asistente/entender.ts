import type { CategoriaPaso, Ingrediente, Problema, Producto, TipoPiel } from "@skincare/contrato";

/** Saca de un mensaje escrito lo que el asistente sabe manejar. Sin IA: solo palabras conocidas. */

/** Minúsculas, sin tildes ni signos. Conserva los decimales ("12,5") y convierte € en "euros". */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/€/g, " euros ")
    .replace(/(\d)[.,](?=\d)/g, "$1#")
    .replace(/[^a-z0-9#]+/g, " ")
    .replace(/#/g, ".")
    .trim();
}

type Vocabulario<T extends string> = readonly (readonly [T, RegExp])[];

const CATEGORIAS: Vocabulario<CategoriaPaso> = [
  ["desmaquillante", /\b(desmaquill|micelar|quitar(me)? el maquillaje)/],
  ["limpiador", /\b(limpiador|limpieza|limpiar(me)? la cara|lavar(me)? la cara|jabon)/],
  ["serum", /\bserum/],
  ["tratamiento", /\b(tratamiento|antiimperfeccion)/],
  ["exfoliante", /\b(exfolia|peeling)/],
  ["fotoprotector", /\b(solar(es)?|spf|fotoprotector(es)?|protector(es)?|bloqueador)\b/],
  ["hidratante", /\b(hidratantes?|hidratar|cremas?)\b/],
];

const INGREDIENTES_TEXTO: Vocabulario<Ingrediente> = [
  ["ceramidas", /\bceramida/],
  ["acido-hialuronico", /\bhialuronic/],
  ["glicerina", /\bglicerina/],
  ["urea", /\burea\b/],
  ["escualano", /\b(escualano|squalane?)\b/],
  ["pantenol", /\b(pantenol|b5)\b/],
  ["centella", /\b(centella|cica)\b/],
  ["niacinamida", /\b(niacinamida|vitamina b3)\b/],
  ["zinc", /\bzinc\b/],
  ["acido-salicilico", /\b(salicilic|bha\b)/],
  ["acido-azelaico", /\bazelaic/],
  ["retinoide", /\b(retinol|retinoide|retinal|vitamina a\b)/],
  ["vitamina-c", /\b(vitamina c\b|ascorbic)/],
  ["aha", /\b(ahas?\b|glicolic|lactic|alfa hidroxi)/],
];

const PROBLEMAS_TEXTO: Vocabulario<Problema> = [
  ["acne", /\b(acne|grano|granit|espinilla|imperfeccion)/],
  ["manchas", /(mancha|\bmelasma|hiperpigment)/],
  ["rojeces", /\b(rojec|enrojec|cuperosis|(cara|piel) roja)/],
  ["arrugas", /(\barruga|antiarruga|\bantiedad|\benvejec|\blineas de expresion)/],
  ["deshidratacion", /\b(deshidrat|tirante)/],
  ["poros", /\b(poros?\b|puntos negros|brillos?\b)/],
  ["textura", /\b(textura|rugos)/],
];

const TIPOS_TEXTO: Vocabulario<TipoPiel> = [
  ["sensible", /\b(sensibles?|reactiva)\b/],
  ["mixta", /\bmixtas?\b/],
  ["grasa", /\b(grasas?|grasienta)\b/],
  ["seca", /\bsecas?\b/],
  ["normal", /\b(piel|pieles|cutis) (es )?normal/],
];

function buscarTodos<T extends string>(texto: string, vocabulario: Vocabulario<T>): T[] {
  return vocabulario.filter(([, patron]) => patron.test(texto)).map(([id]) => id);
}

/** Lo que se busca en el catálogo. */
export interface Busqueda {
  categoria: CategoriaPaso | null;
  ingredientes: readonly Ingrediente[];
  /** "Sin retinol": lo que no quiere que lleve. */
  evitar: readonly Ingrediente[];
  problemas: readonly Problema[];
  tipoPiel: TipoPiel | null;
  marca: string | null;
  /** Productos nombrados directamente ("cicaplast"). */
  productos: readonly string[];
  precioMaximo: number | null;
  sinPerfume: boolean;
  masBaratoPrimero: boolean;
}

function leerPrecioMaximo(texto: string): number | null {
  const cifra =
    /\b(?:menos de|debajo de|inferior a|maximo(?: de)?|max|hasta|no mas de|tope(?: de)?) (\d+(?:\.\d+)?)/.exec(texto) ??
    /(?<!\bmas de )\b(\d+(?:\.\d+)?) ?(?:euros?|eur)\b/.exec(texto);
  const euros = Number(cifra?.[1]);
  return euros > 0 ? euros : null;
}

/** Palabras del nombre de un producto que no lo identifican. */
const PALABRAS_COMUNES = new Set(
  `facial ligera suave control crema espumoso aceite active griego pieles purificante locion hidrata natural sensitive defensive balsamo moisture mineral
   marcas specialist emulsion suspension solution solucion tonificante proteccion fusion fluido soothing different factors madagascar`.split(/\s+/),
);

/** Palabras que solo aparecen en productos de una marca y sirven para reconocerlos: "cicaplast", "effaclar"... */
export function palabrasDistintivas(productos: readonly Producto[]): Map<string, string[]> {
  const usos = new Map<string, { marcas: Set<string>; ids: string[] }>();
  for (const p of productos) {
    for (const palabra of new Set(normalizar(p.nombre).split(" "))) {
      const conocida = [CATEGORIAS, INGREDIENTES_TEXTO, PROBLEMAS_TEXTO, TIPOS_TEXTO].some((v) => buscarTodos<string>(palabra, v).length > 0);
      if (palabra.length < 6 || conocida || PALABRAS_COMUNES.has(palabra)) continue;
      const uso = usos.get(palabra) ?? { marcas: new Set(), ids: [] };
      uso.marcas.add(p.marca);
      uso.ids.push(p.id);
      usos.set(palabra, uso);
    }
  }
  return new Map([...usos].filter(([, u]) => u.marcas.size === 1).map(([palabra, u]) => [palabra, u.ids]));
}

/** De los productos nombrados, los que más se parecen a lo escrito: "effaclar duo" es uno; "effaclar", todos. */
function leerProductos(texto: string, productos: readonly Producto[]): string[] {
  const palabras = new Set(texto.split(" "));
  const nombrados = new Set([...palabrasDistintivas(productos)].filter(([palabra]) => palabras.has(palabra)).flatMap(([, ids]) => ids));
  const parecido = (p: Producto) => normalizar(p.nombre).split(" ").filter((palabra) => palabras.has(palabra)).length;
  const candidatos = productos.filter((p) => nombrados.has(p.id));
  const maximo = Math.max(0, ...candidatos.map(parecido));
  return candidatos.filter((p) => parecido(p) === maximo).map((p) => p.id);
}

const RECHAZO = /\b(?:sin|evitar|no (?:quiero|uso|tolero|me (?:gusta|va|sienta)(?: bien)?))(?: (?:nada de|que lleve|el|la|los|las|acido))* ((?:vitamina )?\w+)/g;

function leerEvitados(texto: string): Ingrediente[] {
  return [...texto.matchAll(RECHAZO)].flatMap((m) => buscarTodos(m[1] ?? "", INGREDIENTES_TEXTO));
}

function leerMarca(texto: string, productos: readonly Producto[]): string | null {
  const conAlias = ` ${texto} `.replace(/ (?:la )?roche(?: posay)? /, " la roche posay ").replace(" cera ve ", " cerave ").replace(/ l ?oreal(?: paris)? /, " l oreal paris ");
  return [...new Set(productos.map((p) => p.marca))].find((m) => conAlias.includes(` ${normalizar(m)} `)) ?? null;
}

export function leerBusqueda(texto: string, productos: readonly Producto[]): Busqueda {
  const evitar = leerEvitados(texto);
  const ingredientes = buscarTodos(texto, INGREDIENTES_TEXTO).filter((i) => !evitar.includes(i));
  const categorias = buscarTodos(texto, CATEGORIAS);
  // "Crema" se dice de casi todo: con otra categoría o un ingrediente activo, manda lo demás.
  const soloCrema = /\bcremas?\b/.test(texto) && !/\bhidrata/.test(texto);
  const categoria = categorias[0] ?? null;
  return {
    categoria: categoria === "hidratante" && soloCrema && ingredientes.length > 0 ? null : categoria,
    ingredientes,
    evitar,
    problemas: buscarTodos(texto, PROBLEMAS_TEXTO),
    tipoPiel: buscarTodos(texto, TIPOS_TEXTO)[0] ?? null,
    marca: leerMarca(texto, productos),
    productos: leerProductos(texto, productos),
    precioMaximo: leerPrecioMaximo(texto),
    sinPerfume: /\bsin (perfume|fragancia|olor)/.test(texto),
    masBaratoPrimero: /\b(barat|economic)/.test(texto),
  };
}

/** ¿Dice qué producto se busca, y no solo cómo tiene que ser (precio, tipo de piel...)? */
export function tieneTema(b: Busqueda): boolean {
  return b.categoria !== null || b.ingredientes.length > 0 || b.problemas.length > 0 || b.marca !== null || b.productos.length > 0;
}

export function tieneMatiz(b: Busqueda): boolean {
  return b.tipoPiel !== null || b.precioMaximo !== null || b.sinPerfume || b.masBaratoPrimero || b.evitar.length > 0;
}
