import type { Ingrediente } from "@/lib/dominio/ingredientes";
import type { TipoPiel } from "@/lib/dominio/perfil";
import type { Producto } from "@/lib/dominio/producto";
import type { OpcionProducto, Paso, PasoConProductos } from "@/lib/dominio/rutina";
import type { RequisitoActivo } from "./aplicar-reglas";

export const MAX_ALTERNATIVAS = 3;

interface Contexto {
  tipoPiel: TipoPiel;
  ingredientesExcluidos: readonly Ingrediente[];
  requisitos: readonly RequisitoActivo[];
}

interface Candidato extends OpcionProducto {
  puntuacion: number;
}

function cumpleRequisitos(producto: Producto, paso: Paso, ctx: Contexto): boolean {
  return ctx.requisitos.every((r) => {
    const afecta = r.categorias === "todas" || r.categorias.includes(paso.categoria);
    if (!afecta) return true;
    switch (r.requisito) {
      case "sin-fragancia":
        return producto.sinFragancia;
    }
  });
}

/**
 * Productos válidos para un paso, del mejor al peor.
 *
 * Filtros obligatorios: categoría, ingredientes requeridos, ingredientes excluidos
 * y requisitos (p. ej. sin fragancia). El tipo de piel también lo es, salvo que
 * ningún producto lo cumpla: entonces se relaja para no dejar el paso vacío.
 */
export function candidatosParaPaso(paso: Paso, productos: readonly Producto[], ctx: Contexto): Candidato[] {
  const validos = productos.filter(
    (p) =>
      p.categoria === paso.categoria &&
      (paso.ingredientesRequeridos.length === 0 ||
        paso.ingredientesRequeridos.some((i) => p.ingredientesClave.includes(i))) &&
      !p.ingredientesClave.some((i) => ctx.ingredientesExcluidos.includes(i)) &&
      cumpleRequisitos(p, paso, ctx),
  );
  const paraSuPiel = validos.filter((p) => p.tiposPiel.includes(ctx.tipoPiel));
  const lista = paraSuPiel.length > 0 ? paraSuPiel : validos;

  return lista
    .map((producto) => {
      const requeridos = paso.ingredientesRequeridos.filter((i) => producto.ingredientesClave.includes(i));
      const preferidos = paso.ingredientesPreferidos.filter((i) => producto.ingredientesClave.includes(i));
      return {
        producto,
        coincidencias: [...new Set([...requeridos, ...preferidos])],
        puntuacion:
          requeridos.length * 10 +
          preferidos.length * 3 +
          (producto.sinFragancia ? 1 : 0) +
          (producto.tiposPiel.includes(ctx.tipoPiel) ? 2 : 0),
      };
    })
    // El id desempata para que el resultado no dependa del orden del catálogo
    // (Supabase no garantiza el orden de las filas).
    .sort(
      (a, b) =>
        b.puntuacion - a.puntuacion ||
        a.producto.precio.euros - b.producto.precio.euros ||
        a.producto.id.localeCompare(b.producto.id),
    );
}

function sinPuntuacion({ producto, coincidencias }: Candidato): OpcionProducto {
  return { producto, coincidencias };
}

export interface ResultadoSeleccion {
  pasos: PasoConProductos[];
  /** Pasos no esenciales que se quitaron porque no cabían en el presupuesto. */
  fueraDePresupuesto: Paso[];
  total: number;
  excedePresupuesto: boolean;
}

/**
 * Elige un producto recomendado y alternativas para cada paso sin pasarse del presupuesto.
 *
 * 1. Si ni comprando lo más barato de cada paso se llega, se quitan pasos no
 *    esenciales empezando por los de menor prioridad.
 * 2. Se recorre por prioridad eligiendo el mejor producto que deje dinero para
 *    lo más barato de los pasos que faltan (así lo importante recibe más presupuesto).
 * 3. Las alternativas de cada paso son productos que, cambiados por el
 *    recomendado, mantienen el total dentro del presupuesto.
 */
export function seleccionarProductos(
  pasos: readonly Paso[],
  productos: readonly Producto[],
  ctx: Contexto,
  presupuesto: number | null,
): ResultadoSeleccion {
  const conCandidatos = [...pasos]
    .sort((a, b) => a.prioridad - b.prioridad)
    .map((paso) => ({ paso, candidatos: candidatosParaPaso(paso, productos, ctx) }));

  const minimo = (c: Candidato[]) => (c.length === 0 ? 0 : Math.min(...c.map((x) => x.producto.precio.euros)));

  // 1. Quitar pasos no esenciales hasta que lo mínimo quepa.
  const fueraDePresupuesto: Paso[] = [];
  let activos = conCandidatos;
  if (presupuesto !== null) {
    const costeMinimo = () => activos.reduce((s, x) => s + minimo(x.candidatos), 0);
    while (costeMinimo() > presupuesto) {
      const quitable = [...activos].reverse().find((x) => !x.paso.esencial && x.candidatos.length > 0);
      if (!quitable) break;
      fueraDePresupuesto.push(quitable.paso);
      activos = activos.filter((x) => x !== quitable);
    }
  }

  // 2. Elegir el recomendado de cada paso, por prioridad, reservando lo mínimo para los siguientes.
  const elegidos: (Candidato | null)[] = [];
  let gastado = 0;
  activos.forEach(({ candidatos }, i) => {
    if (candidatos.length === 0) {
      elegidos.push(null);
      return;
    }
    const reserva = activos.slice(i + 1).reduce((s, x) => s + minimo(x.candidatos), 0);
    const disponible = presupuesto === null ? Infinity : presupuesto - gastado - reserva;
    const elegido =
      candidatos.find((c) => c.producto.precio.euros <= disponible) ??
      [...candidatos].sort((a, b) => a.producto.precio.euros - b.producto.precio.euros || a.producto.id.localeCompare(b.producto.id))[0] ??
      null;
    elegidos.push(elegido);
    gastado += elegido?.producto.precio.euros ?? 0;
  });

  const total = redondear(gastado);

  // 3. Alternativas que mantienen el total dentro del presupuesto.
  const resultado: PasoConProductos[] = activos.map(({ paso, candidatos }, i) => {
    const elegido = elegidos[i] ?? null;
    const margen = presupuesto === null ? Infinity : presupuesto - (total - (elegido?.producto.precio.euros ?? 0));
    const alternativas = candidatos
      .filter((c) => c.producto.id !== elegido?.producto.id && c.producto.precio.euros <= margen)
      .slice(0, MAX_ALTERNATIVAS)
      .map(sinPuntuacion);
    return { paso, recomendado: elegido ? sinPuntuacion(elegido) : null, alternativas };
  });

  return {
    pasos: resultado,
    fueraDePresupuesto,
    total,
    excedePresupuesto: presupuesto !== null && total > presupuesto,
  };
}

export function redondear(euros: number): number {
  return Math.round(euros * 100) / 100;
}
