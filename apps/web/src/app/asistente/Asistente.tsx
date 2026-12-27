"use client";

import type { Producto } from "@skincare/contrato";
import { CONVERSACION_NUEVA, type Regla, REGLAS, responder, type Respuesta, SUGERENCIAS_INICIALES } from "@skincare/motor";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState, useSyncExternalStore, ViewTransition } from "react";
import { FotoProducto } from "@/components/rutina/FotoProducto";
import { ReglaExplicada } from "@/components/rutina/ReglaExplicada";
import { buscarTiendas, webOficial } from "@/lib/enlaces-producto";
import { ETIQUETA_CANAL, formatearEuros } from "@/lib/etiquetas";
import { leerPerfilGuardado, perfilDesdeTexto, suscribirPerfil } from "@/lib/perfil-guardado";

const REGLAS_POR_ID: ReadonlyMap<string, Regla> = new Map(REGLAS.map((r) => [r.id, r]));
const MAXIMO_CARACTERES = 300;
const TRANSICION_PAGINA = { adelante: "adelante", atras: "atras", default: "none" } as const;

interface Turno {
  id: number;
  mensaje: string;
  respuesta: Respuesta;
}

function TarjetaProducto({ producto }: { producto: Producto }) {
  const oficial = webOficial(producto);
  const enlace = "rounded-full px-3 py-1.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none";
  return (
    <li className="flex gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-white">
      <div className="shrink-0">
        <FotoProducto producto={producto} tamano={72} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-acento">{producto.marca}</p>
        <p className="font-display text-sm leading-snug font-semibold text-tinta">{producto.nombre}</p>
        <p className="mt-0.5 text-xs text-tinta-suave">{producto.descripcion}</p>
        <p className="mt-1.5 text-xs text-tinta-suave">
          <span className="font-display text-sm font-semibold text-tinta">≈ {formatearEuros(producto.precio.euros)}</span>{" "}
          · {producto.dondeComprar.map((c) => ETIQUETA_CANAL[c]).join(" · ")}
        </p>
        <p className="mt-2 flex flex-wrap gap-2">
          {oficial && (
            <a href={oficial} target="_blank" rel="noreferrer" className={`${enlace} bg-acento text-white hover:bg-acento-oscuro`}>
              Web oficial<span className="sr-only"> de {producto.nombre} (se abre en otra pestaña)</span>
            </a>
          )}
          <a href={buscarTiendas(producto)} target="_blank" rel="noreferrer" className={`${enlace} bg-acento/10 text-acento-oscuro hover:bg-acento/20`}>
            Buscar tiendas<span className="sr-only"> para {producto.nombre} (se abre en otra pestaña)</span>
          </a>
        </p>
      </div>
    </li>
  );
}

function Contenido({ respuesta }: { respuesta: Respuesta }) {
  const reglas = respuesta.reglas.map((id) => REGLAS_POR_ID.get(id)).filter((r): r is Regla => r !== undefined);
  const derivacion = respuesta.tipo === "derivacion";
  return (
    <div className={`cristal rounded-3xl rounded-tl-md p-4 text-sm text-tinta sm:p-5 ${derivacion ? "border-l-4 border-l-amber-400" : ""}`}>
      <div className="space-y-2">
        {respuesta.parrafos.map((p, i) => (
          <p key={p} className={derivacion && i === 0 ? "font-semibold" : ""}>
            {derivacion && i === 0 && <span aria-hidden>⚠️ </span>}
            {p}
          </p>
        ))}
      </div>
      {respuesta.productos.length > 0 && (
        <>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {respuesta.productos.map((p) => (
              <TarjetaProducto key={p.id} producto={p} />
            ))}
          </ul>
          <p className="mt-2 text-xs text-tinta-suave">Precios orientativos. No cobramos comisión por ningún enlace.</p>
        </>
      )}
      {respuesta.enlace && (
        <Link href={respuesta.enlace === "test" ? "/cuestionario" : "/rutina"} transitionTypes={["adelante"]} className="boton-holo mt-4 inline-block rounded-full px-5 py-2.5">
          {respuesta.enlace === "test" ? "Hacer el test" : "Ver mi rutina completa"}
        </Link>
      )}
      {reglas.length > 0 ? (
        <details className="mt-3 rounded-2xl bg-white/60 p-3 open:bg-white/80">
          <summary className="cursor-pointer font-semibold text-acento">¿En qué se basa?</summary>
          <div className="mt-3 space-y-4">
            {reglas.map((r) => (
              <ReglaExplicada key={r.id} regla={r} />
            ))}
          </div>
        </details>
      ) : (
        respuesta.tipo === "duda" && <p className="mt-3 text-xs text-tinta-suave">Información general, sin un estudio enlazado.</p>
      )}
    </div>
  );
}

function Sugerencias({ textos, onElegir }: { textos: readonly string[]; onElegir: (texto: string) => void }) {
  if (textos.length === 0) return null;
  return (
    <ul aria-label="Sugerencias" className="mt-3 flex flex-wrap gap-2">
      {textos.map((t) => (
        <li key={t}>
          <button
            type="button"
            onClick={() => onElegir(t)}
            className="rounded-full border border-acento/25 bg-white/80 px-3.5 py-2 text-left text-sm font-medium text-acento-oscuro transition hover:-translate-y-0.5 hover:bg-white focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none"
          >
            {t}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Conversación con respuestas preparadas. Todo ocurre aquí, en el navegador: nada de lo escrito se envía ni se guarda. */
export function Asistente({ productos }: { productos: readonly Producto[] }) {
  const textoPerfil = useSyncExternalStore(suscribirPerfil, leerPerfilGuardado, () => null);
  const perfil = useMemo(() => perfilDesdeTexto(textoPerfil), [textoPerfil]);
  const [conversacion, setConversacion] = useState(CONVERSACION_NUEVA);
  const [turnos, setTurnos] = useState<readonly Turno[]>([]);
  const [borrador, setBorrador] = useState("");
  const ultimo = useRef<HTMLLIElement>(null);

  // Lleva la vista a la pregunta recién hecha, para leer la respuesta desde el principio.
  useEffect(() => {
    if (turnos.length > 0) ultimo.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [turnos.length]);

  function enviar(texto: string) {
    const mensaje = texto.trim().slice(0, MAXIMO_CARACTERES);
    if (!mensaje) return;
    const r = responder(mensaje, { productos, perfil, conversacion });
    setConversacion(r.conversacion);
    setTurnos([...turnos, { id: turnos.length, mensaje, respuesta: r.respuesta }]);
    setBorrador("");
  }

  function alEnviar(e: FormEvent) {
    e.preventDefault();
    enviar(borrador);
  }

  function empezarDeNuevo() {
    setConversacion(CONVERSACION_NUEVA);
    setTurnos([]);
  }

  return (
    <ViewTransition enter={TRANSICION_PAGINA} exit={TRANSICION_PAGINA} default="none">
      <div className="mx-auto max-w-3xl px-4 pt-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          ¿En qué te <span className="texto-holo">ayudo</span>?
        </h1>
        <p className="mt-3 text-tinta-suave">
          Busca productos del catálogo o resuelve dudas de tu rutina. No es una inteligencia artificial: son respuestas
          preparadas, y lo que escribes no sale de tu navegador.
        </p>

        {turnos.length === 0 && <Sugerencias textos={SUGERENCIAS_INICIALES} onElegir={enviar} />}

        <ol role="log" aria-label="Conversación" className="mt-8 space-y-8">
          {turnos.map((t, i) => {
            const esUltimo = i === turnos.length - 1;
            return (
              <li key={t.id} ref={esUltimo ? ultimo : null} className="scroll-mt-24 animate-aparecer">
                <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-acento px-4 py-2.5 text-sm break-words text-white">
                  <span className="sr-only">Tú: </span>
                  {t.mensaje}
                </p>
                <div className="mt-3">
                  <Contenido respuesta={t.respuesta} />
                  {esUltimo && <Sugerencias textos={t.respuesta.sugerencias} onElegir={enviar} />}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="sticky bottom-0 z-10 mt-8 pb-4">
          <form onSubmit={alEnviar} className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-[0_12px_40px_-12px_rgb(76_29_149/0.45)] ring-1 ring-acento/15 focus-within:ring-2 focus-within:ring-acento">
            <label htmlFor="mensaje" className="sr-only">
              Escribe tu pregunta
            </label>
            {/* text-base: con letra más pequeña, el iPhone amplía la página al escribir. */}
            <input
              id="mensaje"
              value={borrador}
              onChange={(e) => setBorrador(e.target.value)}
              maxLength={MAXIMO_CARACTERES}
              autoComplete="off"
              enterKeyHint="send"
              placeholder="Escribe tu pregunta…"
              className="min-w-0 flex-1 bg-transparent py-2 text-base text-tinta outline-none placeholder:text-tinta-suave"
            />
            <button type="submit" disabled={!borrador.trim()} className="boton-holo shrink-0 rounded-full px-5 py-2.5 text-sm">
              Enviar
            </button>
          </form>
        </div>
        <p className="pb-8 text-center text-xs text-tinta-suave">
          Información general: no sustituye a tu médico ni a tu farmacéutico.
          {turnos.length > 0 && (
            <>
              {" "}
              <button type="button" onClick={empezarDeNuevo} className="font-medium text-acento underline">
                Empezar de nuevo
              </button>
            </>
          )}
        </p>
      </div>
    </ViewTransition>
  );
}
