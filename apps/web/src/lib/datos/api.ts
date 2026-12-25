import {
  esObjeto,
  leerCatalogo,
  leerEvidencia,
  leerOpiniones,
  leerResumen,
  type PasoElegido,
  type Perfil,
  quitarDatosDeSalud,
  RUTAS_API,
  type RutinaNueva,
} from "@skincare/contrato";

/** Cliente HTTP de la API: el único sitio de la web que sabe su dirección y sus rutas. */

const API_EN_DESARROLLO = "http://localhost:4000";
export const TIEMPO_MAXIMO_MS = 10_000;

/** Dirección de la API sin barra final. Lanza un error si falta (salvo en desarrollo) o no es válida. */
export function validarUrlApi(valor: string | undefined, enDesarrollo: boolean): string {
  const texto = valor?.trim() || (enDesarrollo ? API_EN_DESARROLLO : "");
  if (!texto) throw new Error("Falta NEXT_PUBLIC_API_URL: la dirección de la API (ver apps/web/.env.example).");
  if (!URL.canParse(texto)) throw new Error(`NEXT_PUBLIC_API_URL no es una dirección válida: «${texto}».`);
  const url = new URL(texto);
  const esLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && esLocal)) {
    throw new Error(`NEXT_PUBLIC_API_URL tiene que empezar por https:// (http solo vale en localhost): «${texto}».`);
  }
  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}

/** Next.js sustituye estas variables al compilar, por eso se leen con su nombre literal. */
function urlApi(): string {
  return validarUrlApi(process.env.NEXT_PUBLIC_API_URL, process.env.NODE_ENV === "development");
}

function esTiempoAgotado(e: unknown): boolean {
  return e instanceof Error && e.name === "TimeoutError";
}

/** El texto de un `ErrorApi`, o null si el cuerpo es otra cosa (p. ej. una página de error del alojamiento). */
async function mensajeDeError(respuesta: Response): Promise<string | null> {
  try {
    const cuerpo: unknown = await respuesta.json();
    return esObjeto(cuerpo) && typeof cuerpo.error === "string" && cuerpo.error.trim() ? cuerpo.error : null;
  } catch {
    return null;
  }
}

/** Pide unos datos y los valida. Lanza un error que dice qué dirección ha fallado y por qué. */
async function pedir<T>(ruta: string, leer: (x: unknown) => T | null): Promise<T> {
  const url = urlApi() + ruta;
  const fallo = (motivo: string, cause?: unknown) => new Error(`No se pudieron leer los datos de la API (${url}): ${motivo}`, { cause });

  let cuerpo: unknown;
  try {
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS) });
    if (!respuesta.ok) {
      const detalle = await mensajeDeError(respuesta);
      throw fallo(`ha respondido ${respuesta.status}${detalle ? `, «${detalle}»` : ""}.`);
    }
    cuerpo = await respuesta.json();
  } catch (e) {
    if (esTiempoAgotado(e)) throw fallo(`no ha respondido en ${TIEMPO_MAXIMO_MS / 1000} segundos.`, e);
    if (e instanceof SyntaxError) throw fallo("la respuesta no es JSON.", e);
    if (e instanceof TypeError) throw fallo("no se pudo conectar. ¿Está en marcha?", e);
    throw e;
  }
  const datos = leer(cuerpo);
  if (datos === null) throw fallo("la respuesta no cumple el contrato.");
  return datos;
}

export const pedirCatalogo = () => pedir(RUTAS_API.catalogo, leerCatalogo);
export const pedirEvidencia = () => pedir(RUTAS_API.evidencia, leerEvidencia);
export const pedirOpiniones = () => pedir(RUTAS_API.opiniones, leerOpiniones);
export const pedirResumen = () => pedir(RUTAS_API.resumen, leerResumen);

export interface RutinaParaGuardar {
  /** Perfil completo del navegador; a la API solo llega sin datos de salud. */
  perfil: Perfil;
  pasos: readonly PasoElegido[];
  totalEuros: number;
  nombre?: string;
}

export const SESION_CADUCADA = "Tu sesión ha caducado. Vuelve a entrar para guardar la rutina.";

/**
 * Guarda la rutina en la cuenta del usuario. Los datos de salud (embarazo, isotretinoína)
 * se quitan aquí, antes de enviar nada. Los errores están escritos para enseñarlos en pantalla.
 */
export async function guardarRutina(token: string, r: RutinaParaGuardar): Promise<void> {
  const nombre = r.nombre?.trim();
  const cuerpo: RutinaNueva = {
    ...(nombre ? { nombre } : {}),
    perfil: quitarDatosDeSalud(r.perfil),
    pasos: r.pasos.map(({ paso, productoId }) => ({ paso, productoId })),
    totalEuros: Math.round(r.totalEuros * 100) / 100,
  };
  const url = urlApi() + RUTAS_API.rutinas;

  let respuesta: Response;
  try {
    respuesta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
    });
  } catch (e) {
    throw new Error(
      esTiempoAgotado(e)
        ? "El servidor está tardando demasiado, así que no sabemos si la rutina se ha guardado. Inténtalo otra vez en un momento."
        : "No se pudo guardar la rutina: no hay conexión con el servidor. Comprueba tu conexión a internet e inténtalo otra vez.",
      { cause: e },
    );
  }
  if (respuesta.ok) return;
  if (respuesta.status === 401) throw new Error(SESION_CADUCADA);
  const detalle = await mensajeDeError(respuesta);
  throw new Error(`No se pudo guardar la rutina: ${detalle ?? "el servidor ha fallado. Inténtalo otra vez en un momento."}`);
}
