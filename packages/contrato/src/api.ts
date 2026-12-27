import type { LimiteEvidencia, ResumenEvidencia, TipoEstudio } from "./evidencia.ts";
import { TIPOS_ESTUDIO } from "./evidencia.ts";
import { INGREDIENTES, type Ingrediente } from "./ingredientes.ts";
import type { Opinion, Opiniones, TipoPielOpinion } from "./opiniones.ts";
import {
  EXPERIENCIAS_ACTIVOS,
  OBJETIVOS,
  PROBLEMAS,
  RANGOS_EDAD,
  TIPOS_PIEL,
  type PerfilSinSalud,
} from "./perfil.ts";
import { CANALES_VENTA, type ImagenProducto, type Producto } from "./producto.ts";
import { CATEGORIAS_PASO } from "./rutina.ts";
import { esFecha, esObjeto, esTexto, esUno, listaDe } from "./validacion.ts";

/**
 * Lo que viaja entre la web y la API. Cada parte se publica por su cuenta, así que
 * quien recibe valida siempre: la web descarta lo que no entiende (puede venir de una
 * API más nueva) y la API rechaza cualquier dato de más.
 */
export const RUTAS_API = {
  catalogo: "/v1/catalogo",
  evidencia: "/v1/evidencia",
  opiniones: "/v1/opiniones",
  resumen: "/v1/resumen",
  rutinas: "/v1/rutinas",
} as const;

export interface RespuestaCatalogo {
  productos: readonly Producto[];
  /** De dónde sale: Supabase o, como respaldo, el archivo de la API. */
  origen: "supabase" | "archivo";
}

/** Estudios revisados de cada ingrediente. Los que no tienen ninguno no aparecen. */
export type EvidenciaPorIngrediente = Readonly<Partial<Record<Ingrediente, ResumenEvidencia>>>;

export interface ResumenDatos {
  productos: number;
  estudios: number;
}

/** Un paso de la rutina con el producto que ha elegido el usuario (o ninguno). */
export interface PasoElegido {
  paso: string;
  productoId: string | null;
}

/** Cuerpo de POST /v1/rutinas. El perfil va sin datos de salud. */
export interface RutinaNueva {
  nombre?: string;
  perfil: PerfilSinSalud;
  pasos: readonly PasoElegido[];
  totalEuros: number;
}

/** Cuerpo de cualquier respuesta de error. */
export interface ErrorApi {
  error: string;
}

const MAXIMO_PASOS = 30;
const MAXIMO_NOMBRE = 100;

function esPositivo(x: unknown): x is number {
  return typeof x === "number" && Number.isFinite(x) && x > 0;
}

function esCantidad(x: unknown): x is number {
  return typeof x === "number" && Number.isInteger(x) && x >= 0;
}

function esHttps(x: unknown): x is string {
  return typeof x === "string" && x.startsWith("https://");
}

function leerImagen(x: unknown): ImagenProducto | null {
  if (!esObjeto(x) || !esHttps(x.url) || !esHttps(x.fuenteUrl) || !esTexto(x.autoria) || !esTexto(x.licencia)) return null;
  return { url: x.url, fuenteUrl: x.fuenteUrl, autoria: x.autoria, licencia: x.licencia };
}

/**
 * Un producto recibido por la red, o null si no es válido. Un ingrediente desconocido
 * descarta el producto entero: el motor no podría excluirlo si hiciera falta.
 */
export function leerProducto(x: unknown): Producto | null {
  if (!esObjeto(x)) return null;
  const tiposPiel = listaDe(TIPOS_PIEL, x.tiposPiel);
  const ingredientesClave = listaDe(INGREDIENTES, x.ingredientesClave);
  const dondeComprar = listaDe(CANALES_VENTA, x.dondeComprar);
  const { precio, fuenteIngredientes: fuente } = x;
  const imagen = x.imagen === null ? null : leerImagen(x.imagen);
  if (
    !esTexto(x.id) ||
    !esTexto(x.marca) ||
    !esTexto(x.nombre) ||
    !esUno(CATEGORIAS_PASO, x.categoria) ||
    typeof x.descripcion !== "string" ||
    !tiposPiel?.length ||
    !ingredientesClave ||
    typeof x.sinFragancia !== "boolean" ||
    !dondeComprar?.length ||
    !esObjeto(precio) ||
    !esPositivo(precio.euros) ||
    !esUno(["estimado", "comprobado"] as const, precio.tipo) ||
    !esFecha(precio.fecha) ||
    (x.imagen !== null && !imagen) ||
    !esObjeto(fuente) ||
    !esHttps(fuente.url) ||
    !(fuente.codigoBarras === null || esTexto(fuente.codigoBarras)) ||
    !esFecha(fuente.comprobado)
  ) {
    return null;
  }
  return {
    id: x.id,
    marca: x.marca,
    nombre: x.nombre,
    categoria: x.categoria,
    descripcion: x.descripcion,
    tiposPiel,
    ingredientesClave,
    sinFragancia: x.sinFragancia,
    precio: { euros: precio.euros, tipo: precio.tipo, fecha: precio.fecha },
    dondeComprar,
    imagen,
    fuenteIngredientes: { url: fuente.url, codigoBarras: fuente.codigoBarras, comprobado: fuente.comprobado },
  };
}

/** Null si no queda ningún producto válido: sin catálogo no hay rutina que enseñar. */
export function leerCatalogo(x: unknown): RespuestaCatalogo | null {
  if (!esObjeto(x) || !Array.isArray(x.productos) || !esUno(["supabase", "archivo"] as const, x.origen)) return null;
  const productos = x.productos.map(leerProducto).filter((p) => p !== null);
  return productos.length > 0 ? { productos, origen: x.origen } : null;
}

export function leerEvidencia(x: unknown): EvidenciaPorIngrediente | null {
  if (!esObjeto(x)) return null;
  const evidencia: Partial<Record<Ingrediente, ResumenEvidencia>> = {};
  for (const ingrediente of INGREDIENTES) {
    const resumen = x[ingrediente];
    if (!esObjeto(resumen) || !esCantidad(resumen.total) || !Array.isArray(resumen.porTipo)) continue;
    const porTipo: { tipo: TipoEstudio; cantidad: number }[] = [];
    for (const t of resumen.porTipo as unknown[]) {
      if (esObjeto(t) && esUno(TIPOS_ESTUDIO, t.tipo) && esCantidad(t.cantidad)) porTipo.push({ tipo: t.tipo, cantidad: t.cantidad });
    }
    // Opcionales: una API anterior no los envía.
    const limites: LimiteEvidencia[] = [];
    for (const l of Array.isArray(resumen.limites) ? (resumen.limites as unknown[]) : []) {
      if (esObjeto(l) && esTexto(l.texto) && esTexto(l.pmid) && /^\d+$/.test(l.pmid)) limites.push({ texto: l.texto, pmid: l.pmid });
    }
    // Si falta algún tipo, el total no cuadraría con el desglose: mejor no decir nada.
    if (porTipo.reduce((s, t) => s + t.cantidad, 0) === resumen.total) {
      evidencia[ingrediente] = { total: resumen.total, porTipo, limites };
    }
  }
  return evidencia;
}

const PIEL_OPINION = ["seca", "normal", "mixta", "grasa"] as const satisfies readonly TipoPielOpinion[];

function leerOpinion(x: unknown): Opinion | null {
  if (!esObjeto(x) || !esTexto(x.texto) || !esCantidad(x.anio)) return null;
  if (x.tipoPiel !== null && !esUno(PIEL_OPINION, x.tipoPiel)) return null;
  // Si no se entiende de qué producto habla, no se enseña: parecería del recomendado.
  let sobre: Opinion["sobre"] = null;
  if (x.sobre !== null) {
    if (!esObjeto(x.sobre) || !esTexto(x.sobre.nombre) || !esUno(INGREDIENTES, x.sobre.ingrediente)) return null;
    sobre = { nombre: x.sobre.nombre, ingrediente: x.sobre.ingrediente };
  }
  return { texto: x.texto, sobre, tipoPiel: x.tipoPiel, anio: x.anio };
}

export function leerOpiniones(x: unknown): Opiniones | null {
  if (!esObjeto(x) || !esObjeto(x.fuente) || !esObjeto(x.productos)) return null;
  const { nombre, autoria, url, licencia, tienda } = x.fuente;
  if (!esTexto(nombre) || !esTexto(autoria) || !esHttps(url) || !esTexto(licencia) || !esTexto(tienda)) return null;
  const productos: Record<string, Opinion[]> = {};
  for (const [id, lista] of Object.entries(x.productos)) {
    if (Array.isArray(lista)) productos[id] = lista.map(leerOpinion).filter((o) => o !== null);
  }
  return { fuente: { nombre, autoria, url, licencia, tienda }, productos };
}

export function leerResumen(x: unknown): ResumenDatos | null {
  if (!esObjeto(x) || !esCantidad(x.productos) || !esCantidad(x.estudios)) return null;
  return { productos: x.productos, estudios: x.estudios };
}

function soloClaves(x: Record<string, unknown>, permitidas: readonly string[]): boolean {
  return Object.keys(x).every((k) => permitidas.includes(k));
}

const CLAVES_PERFIL = [
  "edad",
  "tipoPiel",
  "problemas",
  "objetivos",
  "usaMaquillaje",
  "experienciaActivos",
  "presupuestoMaximo",
] as const satisfies readonly (keyof PerfilSinSalud)[];

/**
 * Valida el cuerpo de POST /v1/rutinas. Null si algo no cuadra o si sobra cualquier
 * campo: así un dato de salud, conocido o futuro, nunca pasa de aquí.
 */
export function leerRutinaNueva(x: unknown): RutinaNueva | null {
  if (!esObjeto(x) || !soloClaves(x, ["nombre", "perfil", "pasos", "totalEuros"])) return null;
  const { nombre, perfil: p, totalEuros } = x;
  if (nombre !== undefined && (typeof nombre !== "string" || nombre.trim().length > MAXIMO_NOMBRE)) return null;
  if (typeof totalEuros !== "number" || !Number.isFinite(totalEuros) || totalEuros < 0 || totalEuros >= 100_000) return null;

  if (!esObjeto(p) || !soloClaves(p, CLAVES_PERFIL)) return null;
  const problemas = listaDe(PROBLEMAS, p.problemas);
  const objetivos = listaDe(OBJETIVOS, p.objetivos);
  if (
    !esUno(RANGOS_EDAD, p.edad) ||
    !esUno(TIPOS_PIEL, p.tipoPiel) ||
    !problemas ||
    !objetivos ||
    typeof p.usaMaquillaje !== "boolean" ||
    !esUno(EXPERIENCIAS_ACTIVOS, p.experienciaActivos) ||
    !(p.presupuestoMaximo === null || esPositivo(p.presupuestoMaximo))
  ) {
    return null;
  }

  if (!Array.isArray(x.pasos) || x.pasos.length > MAXIMO_PASOS) return null;
  const pasos: PasoElegido[] = [];
  for (const paso of x.pasos as unknown[]) {
    if (!esObjeto(paso) || !soloClaves(paso, ["paso", "productoId"])) return null;
    if (!esTexto(paso.paso) || paso.paso.length > MAXIMO_NOMBRE) return null;
    if (paso.productoId !== null && (!esTexto(paso.productoId) || paso.productoId.length > MAXIMO_NOMBRE)) return null;
    pasos.push({ paso: paso.paso, productoId: paso.productoId });
  }

  return {
    ...(nombre === undefined ? {} : { nombre }),
    perfil: {
      edad: p.edad,
      tipoPiel: p.tipoPiel,
      problemas,
      objetivos,
      usaMaquillaje: p.usaMaquillaje,
      experienciaActivos: p.experienciaActivos,
      presupuestoMaximo: p.presupuestoMaximo,
    },
    pasos,
    totalEuros,
  };
}
