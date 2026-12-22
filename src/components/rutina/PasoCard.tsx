"use client";

import { ViewTransition } from "react";
import { ESTUDIOS } from "@/data/evidencia";
import { RECORTES } from "@/data/recortes";
import { INFO_INGREDIENTES } from "@/lib/dominio/ingredientes";
import { resumirEvidencia, textoEvidencia } from "@/lib/motor/resumen-evidencia";
import {
  ETIQUETA_CANAL,
  ETIQUETA_EVIDENCIA,
  formatearEuros,
  textoFrecuencia,
} from "@/lib/dominio/etiquetas";
import type { Regla } from "@/lib/dominio/regla";
import type { Momento, OpcionProducto, PasoConProductos } from "@/lib/dominio/rutina";
import type { TipoPiel } from "@/lib/dominio/perfil";
import { FotoProducto } from "./FotoProducto";
import { OpinionesClientes } from "./OpinionesClientes";

interface Props {
  numero: number;
  momento: Momento;
  item: PasoConProductos;
  elegido: OpcionProducto | null;
  onElegir: (productoId: string) => void;
  reglas: ReadonlyMap<string, Regla>;
  /** Para enseñar, si la hay, la opinión de alguien con el mismo tipo de piel. */
  tipoPiel: TipoPiel;
}

/** Nombre legible de la fuente de los ingredientes: Open Beauty Facts o la web de la marca. */
function nombreFuente(url: string): string {
  return url.startsWith("https://world.openbeautyfacts.org/") ? "Open Beauty Facts" : "la web oficial de la marca";
}

const FICHA = { producto: "ficha", default: "none" } as const;

/** Nodo numerado de la línea de tiempo, con el color del momento del día. */
function Nodo({ numero, momento }: { numero: number; momento: Momento }) {
  return (
    <span
      aria-hidden
      className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold text-white ring-4 ring-white/70 sm:h-11 sm:w-11 sm:text-base ${
        momento === "manana"
          ? "bg-[linear-gradient(135deg,#fbbf24,#f472b6)] shadow-[0_0_18px_rgb(244_114_182/0.6)]"
          : "bg-[linear-gradient(135deg,#4338ca,#7c3aed)] shadow-[0_0_18px_rgb(124_58_237/0.6)]"
      }`}
    >
      {numero}
    </span>
  );
}

/** Versión reducida para un paso que ya se ha mostrado completo por la mañana. */
function PasoRepetido({ numero, momento, item, elegido }: Pick<Props, "numero" | "momento" | "item" | "elegido">) {
  return (
    <li id={`paso-${item.paso.id}`} className="scroll-mt-24 flex animate-aparecer items-center gap-3 sm:gap-4" style={{ animationDelay: `${numero * 60}ms` }}>
      <Nodo numero={numero} momento={momento} />
      <div className="cristal flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 sm:p-4">
        {elegido && <FotoProducto producto={elegido.producto} tamano={48} />}
        <div className="min-w-0">
          <h3 className="font-display font-semibold text-tinta">{item.paso.titulo}</h3>
          <p className="text-sm text-tinta-suave">
            El mismo que por la mañana{elegido && <>: {elegido.producto.marca} {elegido.producto.nombre}</>}
          </p>
        </div>
      </div>
    </li>
  );
}

export function PasoCard({
  numero,
  momento,
  item,
  elegido,
  onElegir,
  reglas,
  tipoPiel,
  repetido = false,
}: Props & { repetido?: boolean }) {
  if (repetido) return <PasoRepetido numero={numero} momento={momento} item={item} elegido={elegido} />;
  const { paso } = item;
  const opciones = [item.recomendado, ...item.alternativas].filter((o): o is OpcionProducto => o !== null);
  // La misma foto, en pequeño o en grande, comparte nombre: así una vuela hasta el sitio de la otra.
  const nombreFoto = (o: OpcionProducto) => `foto-${paso.id}-${o.producto.id}`;
  const reglasDelPaso = paso.reglas.map((id) => reglas.get(id)).filter((r): r is Regla => r !== undefined);

  return (
    <li id={`paso-${paso.id}`} className="scroll-mt-24 flex animate-aparecer gap-3 sm:gap-4" style={{ animationDelay: `${numero * 60}ms` }}>
      <Nodo numero={numero} momento={momento} />
      <div className="cristal min-w-0 flex-1 rounded-3xl p-4 transition duration-300 hover:shadow-[0_20px_50px_-14px_rgb(124_58_237/0.35)] sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="font-display text-lg font-semibold text-tinta">{paso.titulo}</h3>
          <p className="rounded-full bg-white/70 px-2.5 py-0.5 text-xs font-medium tracking-wide text-acento uppercase">
            {textoFrecuencia(paso.frecuencia)}
          </p>
        </div>

        {elegido ? (
          <div className="mt-4 flex gap-4">
            <div className="group/foto relative shrink-0">
              <div
                aria-hidden
                className="absolute -inset-2 rounded-2xl bg-[conic-gradient(from_0deg,var(--color-holo-rosa),var(--color-holo-lila),var(--color-holo-cielo),var(--color-holo-menta),var(--color-holo-rosa))] opacity-40 blur-xl transition-opacity duration-500 group-hover/foto:opacity-80"
              />
              <div className="relative transition-transform duration-500 group-hover/foto:scale-105 group-hover/foto:-rotate-2">
                <ViewTransition key={elegido.producto.id} name={nombreFoto(elegido)} share="vuelo" default="none">
                  <FotoProducto producto={elegido.producto} tamano={112} />
                </ViewTransition>
              </div>
            </div>
            <ViewTransition key={`ficha-${elegido.producto.id}`} enter={FICHA} exit={FICHA} default="none">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-acento">{elegido.producto.marca}</p>
              <p className="font-display leading-snug font-semibold text-tinta">{elegido.producto.nombre}</p>
              <p className="mt-1 text-sm text-tinta-suave">{elegido.producto.descripcion}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="font-display text-lg font-semibold text-tinta">≈ {formatearEuros(elegido.producto.precio.euros)}</span>
                <span className="text-tinta-suave">
                  {elegido.producto.dondeComprar.map((c) => ETIQUETA_CANAL[c]).join(" · ")}
                </span>
                {elegido.producto.sinFragancia && (
                  <span className="rounded-full bg-emerald-100/80 px-2 py-0.5 text-xs font-medium text-emerald-800">Sin perfume</span>
                )}
              </p>
            </div>
            </ViewTransition>
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-white/60 p-3 text-sm text-tinta-suave">
            No tenemos todavía un producto en el catálogo que encaje con este paso.
          </p>
        )}

        <p className="mt-4 rounded-2xl bg-white/50 p-3 text-sm text-tinta">
          <span aria-hidden className="mr-1">👉</span>
          {paso.instrucciones}
        </p>

        {opciones.length > 1 && (
          <div className="mt-4">
            <p className="text-xs font-semibold tracking-wide text-tinta-suave uppercase">Otras opciones dentro de tu presupuesto</p>
            <div className="mt-2 flex gap-2 overflow-x-auto p-1 pb-2">
              {opciones.map((o) => {
                const activo = o.producto.id === elegido?.producto.id;
                return (
                  <button
                    key={o.producto.id}
                    type="button"
                    onClick={() => onElegir(o.producto.id)}
                    aria-pressed={activo}
                    title={`${o.producto.marca} ${o.producto.nombre}`}
                    className={`flex w-28 shrink-0 flex-col items-center rounded-2xl p-2 text-center transition duration-300 focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none ${
                      activo
                        ? "borde-holo shadow-[0_8px_24px_-8px_rgb(124_58_237/0.5)]"
                        : "border-2 border-white/80 bg-white/50 hover:-translate-y-1 hover:bg-white"
                    }`}
                  >
                    {activo ? (
                      <FotoProducto producto={o.producto} tamano={56} />
                    ) : (
                      <ViewTransition name={nombreFoto(o)} share="vuelo" default="none">
                        <FotoProducto producto={o.producto} tamano={56} />
                      </ViewTransition>
                    )}
                    <span className="mt-1 line-clamp-2 text-xs text-tinta-suave">{o.producto.marca}</span>
                    <span className="text-xs font-semibold text-tinta">{formatearEuros(o.producto.precio.euros)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <details className="group mt-4 rounded-2xl bg-white/60 p-3 text-sm open:bg-white/80">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-acento [&::-webkit-details-marker]:hidden">
            <span
              aria-hidden
              className="flex h-6 w-6 items-center justify-center rounded-full bg-acento/10 transition-transform duration-300 group-open:rotate-45"
            >
              +
            </span>
            ¿Por qué este paso y este producto?
          </summary>
          <div className="mt-3 space-y-4">
            {elegido && elegido.coincidencias.length > 0 && (
              <div>
                <p className="font-medium text-tinta">Lo que lleva y para qué sirve</p>
                <ul className="mt-1 space-y-1">
                  {elegido.coincidencias.map((i) => {
                    const evidencia = textoEvidencia(resumirEvidencia(i, ESTUDIOS));
                    return (
                      <li key={i} className="text-tinta">
                        <span className="font-medium">{INFO_INGREDIENTES[i].nombre}:</span> {INFO_INGREDIENTES[i].queHace}
                        {evidencia && <span className="block text-xs text-tinta-suave">{evidencia}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {reglasDelPaso.map((r) => (
              <div key={r.id}>
                <p className="font-medium text-tinta">
                  {r.nombre}{" "}
                  <span className="ml-1 rounded-full bg-acento/10 px-2 py-0.5 text-xs font-medium text-acento">
                    {ETIQUETA_EVIDENCIA[r.evidencia]}
                  </span>
                </p>
                <p className="mt-1 text-tinta">{r.justificacion}</p>
                {r.referencias.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-xs text-tinta-suave">
                    {r.referencias.map((ref) => (
                      <li key={ref.pmid}>
                        <a
                          className="underline hover:text-acento"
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
              <OpinionesClientes producto={elegido.producto} tipoPiel={tipoPiel} />
            )}
            {elegido && (
              <p className="text-xs text-tinta-suave">
                Ingredientes comprobados en{" "}
                <a className="underline hover:text-acento" href={elegido.producto.fuenteIngredientes.url} target="_blank" rel="noreferrer">
                  {nombreFuente(elegido.producto.fuenteIngredientes.url)}
                </a>{" "}
                ({elegido.producto.fuenteIngredientes.comprobado}). Las marcas a veces cambian sus fórmulas: revisa el
                envase. Precio orientativo.
                {elegido.producto.imagen && <> Foto: {elegido.producto.imagen.autoria}, {elegido.producto.imagen.licencia}{RECORTES[elegido.producto.id] && ", con el fondo recortado"}.</>}
              </p>
            )}
          </div>
        </details>
      </div>
    </li>
  );
}
