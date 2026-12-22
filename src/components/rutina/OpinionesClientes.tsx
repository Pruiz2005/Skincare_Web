import { OPINIONES } from "@/data/opiniones";
import { INFO_INGREDIENTES, type Ingrediente } from "@/lib/dominio/ingredientes";
import type { TipoPiel } from "@/lib/dominio/perfil";
import type { Producto } from "@/lib/dominio/producto";
import { textoOpinion, type TextoOpinion } from "@/lib/motor/resumen-opiniones";

function Linea({ titulo, texto }: { titulo: string; texto: TextoOpinion }) {
  return (
    <li>
      <span className="font-medium text-tinta">{titulo}:</span> {texto.principal}
      {texto.comparacion && <>, {texto.comparacion}</>}.
      {texto.tuPiel && <span className="block text-xs text-tinta-suave">{texto.tuPiel}</span>}
    </li>
  );
}

/** Estrellas y % de recomendación del propio producto, junto al precio. Nada si no hay datos. */
export function ValoracionProducto({ producto }: { producto: Producto }) {
  const cifras = OPINIONES.productos[producto.id];
  if (!cifras || cifras.recomiendan === null) return null;
  return (
    <span
      className="rounded-full bg-amber-100/80 px-2 py-0.5 text-xs font-medium text-amber-900"
      title={`Opiniones de clientes de ${OPINIONES.fuente.tienda}: no son evidencia científica`}
    >
      ★ {cifras.notaMedia.toLocaleString("es-ES")} · {cifras.recomiendan} % lo recomienda
    </span>
  );
}

/**
 * Lo que opinan quienes han usado el producto o productos con sus ingredientes.
 * Va aparte de los estudios y dice claramente que no es evidencia científica.
 */
export function OpinionesClientes({
  producto,
  ingredientes,
  tipoPiel,
}: {
  producto: Producto;
  ingredientes: readonly Ingrediente[];
  tipoPiel: TipoPiel;
}) {
  const media = OPINIONES.general;
  const delProducto = OPINIONES.productos[producto.id];
  const textoProducto = delProducto ? textoOpinion({ tipo: "producto" }, delProducto, media, tipoPiel) : null;
  const porIngrediente = ingredientes.flatMap((i) => {
    const cifras = OPINIONES.ingredientes[i];
    const texto = cifras
      ? textoOpinion({ tipo: "ingrediente", nombre: INFO_INGREDIENTES[i].nombre }, cifras, media, tipoPiel)
      : null;
    return texto ? [{ ingrediente: i, texto }] : [];
  });
  if (!textoProducto && porIngrediente.length === 0) return null;

  const { fuente } = OPINIONES;
  return (
    <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-3">
      <p className="font-medium text-tinta">
        <span aria-hidden>💬 </span>Lo que opinan quienes los han usado
      </p>
      <ul className="mt-1 space-y-1.5 text-tinta">
        {textoProducto && <Linea titulo="Este producto" texto={textoProducto} />}
        {porIngrediente.map(({ ingrediente, texto }) => (
          <Linea key={ingrediente} titulo={INFO_INGREDIENTES[ingrediente].nombre} texto={texto} />
        ))}
      </ul>
      <p className="mt-2 text-xs text-tinta-suave">
        Son opiniones de clientes de {fuente.tienda} ({fuente.desde.slice(0, 4)}–{fuente.hasta.slice(0, 4)}), no evidencia
        científica: ayudan a saber cómo les fue a otras personas, pero no cambian lo que te recomendamos. Datos:{" "}
        <a className="underline hover:text-acento" href={fuente.url} target="_blank" rel="noreferrer">
          {fuente.nombre}
        </a>
        , {fuente.autoria}, licencia {fuente.licencia}.
      </p>
    </div>
  );
}
