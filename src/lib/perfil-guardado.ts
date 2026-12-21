import {
  EXPERIENCIAS_ACTIVOS,
  OBJETIVOS,
  PROBLEMAS,
  RANGOS_EDAD,
  TIPOS_PIEL,
  type Perfil,
} from "@/lib/dominio/perfil";

const CLAVE = "skincare-app:perfil:v1";

function esUno<T extends string>(valores: readonly T[], x: unknown): x is T {
  return typeof x === "string" && (valores as readonly string[]).includes(x);
}

function listaDe<T extends string>(valores: readonly T[], x: unknown): T[] | null {
  if (!Array.isArray(x)) return null;
  const filtrada = x.filter((v): v is T => esUno(valores, v));
  return filtrada.length === x.length ? filtrada : null;
}

/** Valida datos desconocidos (p. ej. de localStorage). Devuelve null si no son un perfil válido. */
export function validarPerfil(datos: unknown): Perfil | null {
  if (typeof datos !== "object" || datos === null) return null;
  const d = datos as Record<string, unknown>;
  const problemas = listaDe(PROBLEMAS, d.problemas);
  const objetivos = listaDe(OBJETIVOS, d.objetivos);
  const presupuesto = d.presupuestoMaximo;
  if (
    !esUno(RANGOS_EDAD, d.edad) ||
    !esUno(TIPOS_PIEL, d.tipoPiel) ||
    !problemas ||
    !objetivos ||
    typeof d.embarazoOLactancia !== "boolean" ||
    typeof d.isotretinoinaOral !== "boolean" ||
    typeof d.usaMaquillaje !== "boolean" ||
    !esUno(EXPERIENCIAS_ACTIVOS, d.experienciaActivos) ||
    !(presupuesto === null || (typeof presupuesto === "number" && presupuesto > 0))
  ) {
    return null;
  }
  return {
    edad: d.edad,
    tipoPiel: d.tipoPiel,
    problemas,
    objetivos,
    embarazoOLactancia: d.embarazoOLactancia,
    isotretinoinaOral: d.isotretinoinaOral,
    usaMaquillaje: d.usaMaquillaje,
    experienciaActivos: d.experienciaActivos,
    presupuestoMaximo: presupuesto,
  };
}

/** El evento "storage" solo llega a otras pestañas; este avisa a la pestaña actual. */
const EVENTO_CAMBIO = "skincare-app:perfil-cambiado";

export function guardarPerfil(perfil: Perfil): void {
  window.localStorage.setItem(CLAVE, JSON.stringify(perfil));
  window.dispatchEvent(new Event(EVENTO_CAMBIO));
}

/** Texto guardado tal cual (para useSyncExternalStore, que necesita un valor estable). */
export function leerPerfilGuardado(): string | null {
  return window.localStorage.getItem(CLAVE);
}

export function perfilDesdeTexto(texto: string | null): Perfil | null {
  if (!texto) return null;
  try {
    return validarPerfil(JSON.parse(texto));
  } catch {
    return null;
  }
}

/** Avisa cuando el perfil cambia, en esta pestaña o en otra. */
export function suscribirPerfil(avisar: () => void): () => void {
  const enOtraPestana = (e: StorageEvent) => {
    if (e.key === CLAVE) avisar();
  };
  window.addEventListener("storage", enOtraPestana);
  window.addEventListener(EVENTO_CAMBIO, avisar);
  return () => {
    window.removeEventListener("storage", enOtraPestana);
    window.removeEventListener(EVENTO_CAMBIO, avisar);
  };
}
