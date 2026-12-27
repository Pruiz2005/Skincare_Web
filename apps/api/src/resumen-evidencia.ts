import { type Estudio, type Ingrediente, type ResumenEvidencia, TIPOS_ESTUDIO } from "@skincare/contrato";

export function resumirEvidencia(ingrediente: Ingrediente, estudios: readonly Estudio[]): ResumenEvidencia {
  const delIngrediente = estudios.filter((e) => e.ingredientes.includes(ingrediente));
  const porTipo = TIPOS_ESTUDIO.map((tipo) => ({
    tipo,
    cantidad: delIngrediente.filter((e) => e.tipo === tipo).length,
  })).filter((t) => t.cantidad > 0);
  const limites = estudios.flatMap((e) =>
    e.limite?.ingredientes.includes(ingrediente) ? [{ texto: e.limite.texto, pmid: e.pmid }] : [],
  );
  return { total: delIngrediente.length, porTipo, limites };
}
