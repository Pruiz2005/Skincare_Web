import type { Ingrediente } from "@/lib/dominio/ingredientes";
import type { Perfil } from "@/lib/dominio/perfil";
import type { Efecto, PasoNuevo, Regla, RutinaEnConstruccion } from "@/lib/dominio/regla";
import type { Aviso, CategoriaPaso, Paso, RequisitoProducto } from "@/lib/dominio/rutina";

export interface RequisitoActivo {
  requisito: RequisitoProducto;
  categorias: readonly CategoriaPaso[] | "todas";
  regla: string;
}

/** Aviso con la condición que debe cumplir la rutina final para mostrarse (si tiene alguna). */
export interface AvisoPropuesto extends Aviso {
  siRutinaFinal?: (pasos: readonly Paso[]) => boolean;
}

/** Resultado de aplicar las reglas, antes de elegir productos. */
export interface ResultadoReglas {
  pasos: Paso[];
  pospuestos: Paso[];
  ingredientesExcluidos: Ingrediente[];
  requisitos: RequisitoActivo[];
  avisos: AvisoPropuesto[];
  reglasAplicadas: string[];
}

function unir<T>(a: readonly T[], b: readonly T[]): T[] {
  return [...new Set([...a, ...b])];
}

/** Dos reglas que añaden el mismo paso se combinan en uno solo. */
function fusionarPasos(existente: Paso, nuevo: PasoNuevo, regla: string): Paso {
  // Lista vacía de requeridos = "vale cualquiera"; si alguno acepta cualquiera, el resultado también.
  const requeridos =
    existente.ingredientesRequeridos.length === 0 || nuevo.ingredientesRequeridos.length === 0
      ? []
      : unir(existente.ingredientesRequeridos, nuevo.ingredientesRequeridos);
  return {
    ...existente,
    momentos: unir(existente.momentos, nuevo.momentos),
    ingredientesRequeridos: requeridos,
    ingredientesPreferidos: unir(existente.ingredientesPreferidos, nuevo.ingredientesPreferidos),
    esencial: existente.esencial || nuevo.esencial,
    prioridad: Math.min(existente.prioridad, nuevo.prioridad),
    reglas: unir(existente.reglas, [regla]),
  };
}

/**
 * Quita de los pasos los ingredientes excluidos. Si un paso solo tenía sentido
 * por un ingrediente excluido (todos sus requeridos lo están), desaparece.
 */
function aplicarExclusiones(pasos: Paso[], excluidos: readonly Ingrediente[]): Paso[] {
  if (excluidos.length === 0) return pasos;
  const resultado: Paso[] = [];
  for (const paso of pasos) {
    const requeridos = paso.ingredientesRequeridos.filter((i) => !excluidos.includes(i));
    if (paso.ingredientesRequeridos.length > 0 && requeridos.length === 0) continue;
    resultado.push({
      ...paso,
      ingredientesRequeridos: requeridos,
      ingredientesPreferidos: paso.ingredientesPreferidos.filter((i) => !excluidos.includes(i)),
    });
  }
  return resultado;
}

export function aplicarReglas(perfil: Perfil, reglas: readonly Regla[]): ResultadoReglas {
  let pasos: Paso[] = [];
  const pospuestos: Paso[] = [];
  const excluidos: Ingrediente[] = [];
  const requisitos: RequisitoActivo[] = [];
  const avisos: AvisoPropuesto[] = [];
  const reglasAplicadas: string[] = [];

  const ordenadas = [...reglas].sort((a, b) => a.orden - b.orden);

  for (const regla of ordenadas) {
    const estado: RutinaEnConstruccion = { pasos, ingredientesExcluidos: excluidos };
    if (!regla.aplica(perfil, estado)) continue;

    const efectos: readonly Efecto[] = regla.efectos(perfil, estado);
    for (const efecto of efectos) {
      switch (efecto.tipo) {
        case "anadir-paso": {
          const i = pasos.findIndex((p) => p.id === efecto.paso.id);
          const existente = pasos[i];
          if (existente) {
            pasos[i] = fusionarPasos(existente, efecto.paso, regla.id);
          } else {
            pasos.push({ ...efecto.paso, reglas: [regla.id] });
          }
          break;
        }
        case "modificar-paso": {
          pasos = pasos.map((p) =>
            p.id === efecto.id ? { ...p, ...efecto.cambios, reglas: unir(p.reglas, [regla.id]) } : p,
          );
          break;
        }
        case "quitar-paso": {
          pasos = pasos.filter((p) => p.id !== efecto.id);
          break;
        }
        case "excluir-ingredientes": {
          for (const ing of efecto.ingredientes) if (!excluidos.includes(ing)) excluidos.push(ing);
          break;
        }
        case "requisito": {
          requisitos.push({ requisito: efecto.requisito, categorias: efecto.categorias, regla: regla.id });
          break;
        }
        case "aviso": {
          avisos.push({ nivel: efecto.nivel, mensaje: efecto.mensaje, regla: regla.id, siRutinaFinal: efecto.siRutinaFinal });
          break;
        }
        case "posponer-pasos": {
          for (const id of efecto.ids) {
            const paso = pasos.find((p) => p.id === id);
            if (paso) pospuestos.push(paso);
          }
          pasos = pasos.filter((p) => !efecto.ids.includes(p.id));
          break;
        }
      }
    }
    // Las exclusiones se aplican en cada vuelta para que las reglas siguientes
    // vean la rutina ya sin los ingredientes prohibidos.
    pasos = aplicarExclusiones(pasos, excluidos);
    reglasAplicadas.push(regla.id);
  }

  return { pasos, pospuestos, ingredientesExcluidos: excluidos, requisitos, avisos, reglasAplicadas };
}
