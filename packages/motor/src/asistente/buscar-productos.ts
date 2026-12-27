import type { CategoriaPaso, Ingrediente, Perfil, Problema, Producto } from "@skincare/contrato";
import { IRRITAN } from "./dudas.ts";
import { aplicarReglas } from "../aplicar-reglas.ts";
import { REGLAS } from "../reglas.ts";
import type { Busqueda } from "./entender.ts";
import type { Condiciones } from "./seguridad.ts";

export const MAXIMO_PRODUCTOS = 4;

/** Qué buscar para cada problema. Los ingredientes son los que piden las reglas R08 a R16. */
const PARA_PROBLEMA: Record<Problema, { ingredientes: readonly Ingrediente[]; categorias: readonly CategoriaPaso[] }> = {
  acne: { ingredientes: ["acido-salicilico", "acido-azelaico", "niacinamida"], categorias: ["tratamiento"] },
  manchas: { ingredientes: ["acido-azelaico", "vitamina-c", "despigmentante"], categorias: ["tratamiento", "serum", "fotoprotector"] },
  rojeces: { ingredientes: ["acido-azelaico", "niacinamida", "pantenol", "centella"], categorias: ["tratamiento", "hidratante"] },
  arrugas: { ingredientes: ["retinoide"], categorias: ["serum"] },
  deshidratacion: { ingredientes: ["acido-hialuronico"], categorias: ["serum", "hidratante"] },
  poros: { ingredientes: ["acido-salicilico", "niacinamida", "zinc"], categorias: ["limpiador", "tratamiento"] },
  textura: { ingredientes: ["aha"], categorias: ["exfoliante"] },
};

const PERFIL_NEUTRO: Perfil = {
  edad: "25-34",
  tipoPiel: "normal",
  problemas: [],
  objetivos: [],
  embarazoOLactancia: false,
  isotretinoinaOral: false,
  usaMaquillaje: false,
  experienciaActivos: "algo",
  presupuestoMaximo: null,
};

/**
 * Lo que no se puede enseñar a esta persona. Lo deciden las mismas reglas que la rutina, con
 * lo que respondió en el test y lo que haya contado en la conversación.
 */
export function limitesDeSeguridad(perfil: Perfil | null, busqueda: Busqueda, condiciones: Condiciones) {
  const base = perfil ?? PERFIL_NEUTRO;
  const { ingredientesExcluidos, requisitos } = aplicarReglas(
    {
      ...base,
      edad: condiciones.menor ? "menor-18" : base.edad,
      tipoPiel: busqueda.tipoPiel ?? base.tipoPiel,
      problemas: [...new Set([...base.problemas, ...busqueda.problemas])],
      embarazoOLactancia: base.embarazoOLactancia || condiciones.embarazoOLactancia,
      isotretinoinaOral: base.isotretinoinaOral || condiciones.isotretinoinaOral,
    },
    REGLAS,
  );
  return { ingredientesExcluidos, sinPerfume: requisitos.some((r) => r.requisito === "sin-fragancia" && r.categorias === "todas") };
}

export interface ResultadoBusqueda {
  productos: readonly Producto[];
  /** Ingredientes pedidos que no se enseñan por seguridad. */
  excluidos: readonly Ingrediente[];
  /** No había nada por ese precio: se enseña lo más barato que cumple lo demás. */
  sobrePrecio: boolean;
}

export function buscarProductos(
  busqueda: Busqueda,
  catalogo: readonly Producto[],
  perfil: Perfil | null,
  condiciones: Condiciones,
): ResultadoBusqueda {
  const limites = limitesDeSeguridad(perfil, busqueda, condiciones);
  const tipoPiel = busqueda.tipoPiel ?? perfil?.tipoPiel ?? null;
  const deProblemas = busqueda.problemas.map((p) => PARA_PROBLEMA[p]);
  const preferidos = deProblemas.flatMap((p) => p.ingredientes);
  // Si se nombra un producto, solo se comprueba que sea seguro para esa persona.
  const nombrado = busqueda.productos.length > 0;

  const cumple = (p: Producto) => {
    if (p.ingredientesClave.some((i) => limites.ingredientesExcluidos.includes(i))) return false;
    if (p.ingredientesClave.some((i) => busqueda.evitar.includes(i))) return false;
    if ((busqueda.sinPerfume || limites.sinPerfume) && !p.sinFragancia) return false;
    if (nombrado) return busqueda.productos.includes(p.id);
    if (busqueda.marca && p.marca !== busqueda.marca) return false;
    if (busqueda.categoria && p.categoria !== busqueda.categoria) return false;
    if (tipoPiel && !p.tiposPiel.includes(tipoPiel)) return false;
    if (!busqueda.ingredientes.every((i) => p.ingredientesClave.includes(i))) return false;
    // Con categoría, el problema solo ordena; sin ella, decide qué productos sirven.
    return (
      busqueda.categoria !== null ||
      busqueda.ingredientes.length > 0 ||
      deProblemas.every((x) => x.categorias.includes(p.categoria) && x.ingredientes.some((i) => p.ingredientesClave.includes(i)))
    );
  };
  // Los activos que irritan solo van delante si se piden: "un sérum" no es "un sérum con retinol".
  const pedidos = [...busqueda.ingredientes, ...preferidos];
  const irritaSinPedirlo = (p: Producto) => p.ingredientesClave.some((i) => IRRITAN.includes(i) && !pedidos.includes(i));
  const puntos = (p: Producto) =>
    preferidos.filter((i) => p.ingredientesClave.includes(i)).length * 3 + (p.sinFragancia ? 1 : 0) - (irritaSinPedirlo(p) ? 5 : 0);
  const porPrecio = (a: Producto, b: Producto) => a.precio.euros - b.precio.euros || a.id.localeCompare(b.id);

  const validos = catalogo.filter(cumple);
  const maximo = busqueda.precioMaximo;
  const asequibles = maximo === null ? validos : validos.filter((p) => p.precio.euros <= maximo);
  const sobrePrecio = asequibles.length === 0 && validos.length > 0;
  const ordenados = sobrePrecio
    ? [...validos].sort(porPrecio)
    : [...asequibles].sort((a, b) => (busqueda.masBaratoPrimero ? 0 : puntos(b) - puntos(a)) || porPrecio(a, b));

  return {
    productos: ordenados.slice(0, sobrePrecio ? 1 : MAXIMO_PRODUCTOS),
    excluidos: busqueda.ingredientes.filter((i) => limites.ingredientesExcluidos.includes(i)),
    sobrePrecio,
  };
}
