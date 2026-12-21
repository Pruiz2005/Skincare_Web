"use client";

import { ESTUDIOS } from "@/data/evidencia";
import { INFO_INGREDIENTES } from "@/lib/dominio/ingredientes";
import { resumirEvidencia, textoEvidencia } from "@/lib/motor/resumen-evidencia";
import {
  ETIQUETA_CANAL,
  ETIQUETA_EVIDENCIA,
  formatearEuros,
  textoFrecuencia,
} from "@/lib/dominio/etiquetas";
import type { Regla } from "@/lib/dominio/regla";
import type { OpcionProducto, PasoConProductos } from "@/lib/dominio/rutina";
import { FotoProducto } from "./FotoProducto";

interface Props {
  numero: number;
  item: PasoConProductos;
  elegido: OpcionProducto | null;
  onElegir: (productoId: string) => void;
  reglas: ReadonlyMap<string, Regla>;
}

/** Versión reducida para un paso que ya se ha mostrado completo por la mañana. */
function PasoRepetido({ numero, item, elegido }: Pick<Props, "numero" | "item" | "elegido">) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-sm font-semibold text-rose-700">
        {numero}
      </span>
      {elegido && <FotoProducto producto={elegido.producto} tamano={48} />}
      <div className="min-w-0">
        <h3 className="font-semibold text-stone-900">{item.paso.titulo}</h3>
        <p className="text-sm text-stone-600">
          El mismo que por la mañana{elegido && <>: {elegido.producto.marca} {elegido.producto.nombre}</>}
        </p>
      </div>
    </li>
  );
}

export function PasoCard({ numero, item, elegido, onElegir, reglas, repetido = false }: Props & { repetido?: boolean }) {
  if (repetido) return <PasoRepetido numero={numero} item={item} elegido={elegido} />;
  const { paso } = item;
  const opciones = [item.recomendado, ...item.alternativas].filter((o): o is OpcionProducto => o !== null);
  const reglasDelPaso = paso.reglas.map((id) => reglas.get(id)).filter((r): r is Regla => r !== undefined);

  return (
    <li className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
      <div className="flex items-baseline gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-sm font-semibold text-rose-700">
          {numero}
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold text-stone-900">{paso.titulo}</h3>
          <p className="text-xs uppercase tracking-wide text-stone-500">{textoFrecuencia(paso.frecuencia)}</p>
        </div>
      </div>

      {elegido ? (
        <div className="mt-4 flex gap-4">
          <FotoProducto producto={elegido.producto} tamano={112} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-stone-500">{elegido.producto.marca}</p>
            <p className="font-medium leading-snug text-stone-900">{elegido.producto.nombre}</p>
            <p className="mt-1 text-sm text-stone-600">{elegido.producto.descripcion}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-semibold text-stone-900">≈ {formatearEuros(elegido.producto.precio.euros)}</span>
              <span className="text-stone-500">
                {elegido.producto.dondeComprar.map((c) => ETIQUETA_CANAL[c]).join(" · ")}
              </span>
              {elegido.producto.sinFragancia && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">Sin perfume</span>
              )}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-lg bg-stone-50 p-3 text-sm text-stone-600">
          No tenemos todavía un producto en el catálogo que encaje con este paso.
        </p>
      )}

      <p className="mt-4 text-sm text-stone-700">{paso.instrucciones}</p>

      {opciones.length > 1 && (
        <div className="mt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Otras opciones dentro de tu presupuesto</p>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {opciones.map((o) => {
              const activo = o.producto.id === elegido?.producto.id;
              return (
                <button
                  key={o.producto.id}
                  type="button"
                  onClick={() => onElegir(o.producto.id)}
                  aria-pressed={activo}
                  title={`${o.producto.marca} ${o.producto.nombre}`}
                  className={`flex w-28 shrink-0 flex-col items-center rounded-xl border p-2 text-center ${
                    activo ? "border-rose-500 ring-1 ring-rose-500" : "border-stone-200 hover:border-stone-300"
                  }`}
                >
                  <FotoProducto producto={o.producto} tamano={56} />
                  <span className="mt-1 line-clamp-2 text-xs text-stone-700">{o.producto.marca}</span>
                  <span className="text-xs font-semibold text-stone-900">{formatearEuros(o.producto.precio.euros)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <details className="group mt-4 rounded-xl bg-stone-50 p-3 text-sm">
        <summary className="cursor-pointer font-medium text-rose-700">¿Por qué este paso y este producto?</summary>
        <div className="mt-3 space-y-4">
          {elegido && elegido.coincidencias.length > 0 && (
            <div>
              <p className="font-medium text-stone-900">Lo que lleva y para qué sirve</p>
              <ul className="mt-1 space-y-1">
                {elegido.coincidencias.map((i) => {
                  const evidencia = textoEvidencia(resumirEvidencia(i, ESTUDIOS));
                  return (
                    <li key={i} className="text-stone-700">
                      <span className="font-medium">{INFO_INGREDIENTES[i].nombre}:</span> {INFO_INGREDIENTES[i].queHace}
                      {evidencia && <span className="block text-xs text-stone-500">{evidencia}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {reglasDelPaso.map((r) => (
            <div key={r.id}>
              <p className="font-medium text-stone-900">
                {r.nombre}{" "}
                <span className="ml-1 rounded-full bg-white px-2 py-0.5 text-xs font-normal text-stone-500">
                  {ETIQUETA_EVIDENCIA[r.evidencia]}
                </span>
              </p>
              <p className="mt-1 text-stone-700">{r.justificacion}</p>
              {r.referencias.length > 0 && (
                <ul className="mt-1 space-y-0.5 text-xs text-stone-500">
                  {r.referencias.map((ref) => (
                    <li key={ref.pmid}>
                      <a
                        className="underline hover:text-stone-700"
                        href={ref.doi ? `https://doi.org/${ref.doi}` : `https://pubmed.ncbi.nlm.nih.gov/${ref.pmid}/`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {ref.cita}
                      </a>{" "}
                      (PMID {ref.pmid})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {elegido && (
            <p className="text-xs text-stone-500">
              Ingredientes comprobados en{" "}
              <a className="underline" href={elegido.producto.fuenteIngredientes.url} target="_blank" rel="noreferrer">
                Open Beauty Facts
              </a>{" "}
              ({elegido.producto.fuenteIngredientes.comprobado}). Las marcas a veces cambian sus fórmulas: revisa el
              envase. Precio orientativo.
              {elegido.producto.imagen && <> Foto: {elegido.producto.imagen.autoria}, {elegido.producto.imagen.licencia}.</>}
            </p>
          )}
        </div>
      </details>
    </li>
  );
}
