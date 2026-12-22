import type { Ingrediente } from "./ingredientes";
import type { Perfil } from "./perfil";
import type { CategoriaPaso, NivelAviso, Paso, RequisitoProducto } from "./rutina";

/** Grado de respaldo de una regla. */
export type NivelEvidencia =
  | "alta" // ensayos clínicos aleatorizados o guías clínicas
  | "moderada" // ensayos pequeños o revisiones
  | "consenso"; // práctica dermatológica habitual sin ensayos específicos

export interface Referencia {
  cita: string;
  /** PMID comprobado en PubMed. */
  pmid: string;
  doi: string | null;
}

export type PasoNuevo = Omit<Paso, "reglas">;

export type Efecto =
  | { tipo: "anadir-paso"; paso: PasoNuevo }
  | { tipo: "modificar-paso"; id: string; cambios: Partial<Omit<PasoNuevo, "id">> }
  | { tipo: "quitar-paso"; id: string }
  | { tipo: "excluir-ingredientes"; ingredientes: readonly Ingrediente[] }
  | { tipo: "requisito"; requisito: RequisitoProducto; categorias: readonly CategoriaPaso[] | "todas" }
  | {
      tipo: "aviso";
      nivel: NivelAviso;
      mensaje: string;
      /**
       * Si se indica, el aviso solo se muestra si la rutina final la cumple: una regla
       * posterior o el presupuesto pueden quitar los pasos de los que habla.
       */
      siRutinaFinal?: (pasos: readonly Paso[]) => boolean;
    }
  | { tipo: "posponer-pasos"; ids: readonly string[] };

/** Estado de la rutina mientras se aplican las reglas (lo que una regla puede consultar). */
export interface RutinaEnConstruccion {
  pasos: readonly Paso[];
  ingredientesExcluidos: readonly Ingrediente[];
}

export interface Regla {
  id: string;
  nombre: string;
  /** Se aplican de menor a mayor. Las reglas de seguridad van al final. */
  orden: number;
  aplica: (perfil: Perfil, rutina: RutinaEnConstruccion) => boolean;
  efectos: (perfil: Perfil, rutina: RutinaEnConstruccion) => readonly Efecto[];
  /** Explicación en lenguaje claro de por qué existe la regla. */
  justificacion: string;
  evidencia: NivelEvidencia;
  referencias: readonly Referencia[];
}
