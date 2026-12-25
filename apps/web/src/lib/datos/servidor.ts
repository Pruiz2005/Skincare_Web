import {
  type EvidenciaPorIngrediente,
  INGREDIENTES,
  type Opiniones,
  type ResumenDatos,
} from "@skincare/contrato";
import { ESTUDIOS } from "@/data/evidencia";
import { OPINIONES } from "@/data/opiniones";
import { resumirEvidencia } from "@/lib/resumen-evidencia";
import { obtenerCatalogo } from "./catalogo-servidor";

/**
 * Única puerta de las páginas a los datos. Ninguna pantalla importa los archivos de
 * datos ni sabe de dónde salen.
 */
export { obtenerCatalogo };

export async function obtenerEvidencia(): Promise<EvidenciaPorIngrediente> {
  const resumenes = INGREDIENTES.map((i) => [i, resumirEvidencia(i, ESTUDIOS)] as const);
  return Object.fromEntries(resumenes.filter(([, r]) => r.total > 0));
}

export async function obtenerOpiniones(): Promise<Opiniones> {
  return OPINIONES;
}

export async function obtenerResumen(): Promise<ResumenDatos> {
  const { productos } = await obtenerCatalogo();
  return { productos: productos.length, estudios: ESTUDIOS.length };
}
