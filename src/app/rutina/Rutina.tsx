"use client";

import Link from "next/link";
import { addTransitionType, startTransition, useEffect, useMemo, useState, useSyncExternalStore, ViewTransition } from "react";
import { CieloNocturno, type Origen } from "@/components/rutina/CieloNocturno";
import { CompartirRutina } from "@/components/rutina/CompartirRutina";
import { GuardarRutina } from "@/components/rutina/GuardarRutina";
import { NeceserAnimado, TiraNeceser, type PiezaNeceser } from "@/components/rutina/Neceser";
import { PasoCard } from "@/components/rutina/PasoCard";
import { ETIQUETA_EDAD, ETIQUETA_MOMENTO, INFO_TIPO_PIEL, formatearEuros } from "@/lib/dominio/etiquetas";
import type { Perfil } from "@/lib/dominio/perfil";
import type { Producto } from "@/lib/dominio/producto";
import type { Regla } from "@/lib/dominio/regla";
import { pasosDelMomento, type Momento, type OpcionProducto, type PasoConProductos } from "@/lib/dominio/rutina";
import { generarRutina } from "@/lib/motor/generar-rutina";
import { redondear } from "@/lib/motor/seleccionar-productos";
import { REGLAS } from "@/lib/motor/reglas";
import { guardarPerfil, leerPerfilGuardado, perfilDesdeTexto, suscribirPerfil } from "@/lib/perfil-guardado";
import { hayRevelado, olvidarRevelado } from "@/lib/revelar-rutina";
import { OPCIONES_PRESUPUESTO } from "@/lib/presupuestos";

const REGLAS_POR_ID: ReadonlyMap<string, Regla> = new Map(REGLAS.map((r) => [r.id, r]));
const MOMENTOS: readonly Momento[] = ["manana", "noche"];
const TRANSICION_MOMENTO = { horizonte: "horizonte", default: "none" } as const;
const TRANSICION_PAGINA = { adelante: "adelante", atras: "atras", default: "none" } as const;

/** Interruptor mañana/noche: una pastilla que se desliza con un sol o una luna. */
function SelectorMomento({ momento, onCambiar }: { momento: Momento; onCambiar: (m: Momento, origen: Origen) => void }) {
  const noche = momento === "noche";
  return (
    <div role="tablist" aria-label="Momento del día" className="cristal relative grid w-full max-w-sm grid-cols-2 rounded-full p-1.5">
      <span
        aria-hidden
        className={`absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded-full transition-all duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
          noche
            ? "translate-x-full bg-[linear-gradient(135deg,#312e81,#6d28d9)] shadow-[0_8px_24px_-6px_rgb(76_29_149/0.7)]"
            : "bg-[linear-gradient(135deg,#fbbf24,#f472b6)] shadow-[0_8px_24px_-6px_rgb(244_114_182/0.7)]"
        }`}
      />
      {MOMENTOS.map((m) => {
        const activo = m === momento;
        return (
          <button
            key={m}
            type="button"
            role="tab"
            id={`pestana-${m}`}
            aria-selected={activo}
            aria-controls="panel-momento"
            onClick={(e) => {
              const caja = e.currentTarget.getBoundingClientRect();
              onCambiar(m, { x: Math.round(caja.left + caja.width / 2), y: Math.round(caja.top + caja.height / 2) });
            }}
            className={`relative z-10 flex items-center justify-center gap-2 rounded-full py-2.5 font-display font-semibold transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none ${
              activo ? "text-white" : "text-tinta-suave hover:text-tinta"
            }`}
          >
            <span aria-hidden className={`inline-block transition-transform duration-700 ${activo ? "scale-125 rotate-[360deg]" : ""}`}>
              {m === "manana" ? "☀️" : "🌙"}
            </span>
            {ETIQUETA_MOMENTO[m]}
          </button>
        );
      })}
    </div>
  );
}

function elegidoPara(item: PasoConProductos, elecciones: Readonly<Record<string, string>>): OpcionProducto | null {
  const id = elecciones[item.paso.id];
  if (!id) return item.recomendado;
  return [item.recomendado, ...item.alternativas].find((o) => o?.producto.id === id) ?? item.recomendado;
}

export function Rutina({ productos }: { productos: readonly Producto[] }) {
  const texto = useSyncExternalStore(suscribirPerfil, leerPerfilGuardado, () => null);
  const perfil = useMemo(() => perfilDesdeTexto(texto), [texto]);

  if (!perfil) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24">
        <div className="cristal animate-aparecer rounded-[2rem] p-10 text-center">
          <span aria-hidden className="mx-auto block h-16 w-16 animate-girar-lento rounded-full bg-[conic-gradient(from_0deg,var(--color-holo-rosa),var(--color-holo-lila),var(--color-holo-cielo),var(--color-holo-menta),var(--color-holo-rosa))] blur-[2px]" />
          <h1 className="mt-6 font-display text-2xl font-semibold">Aún no tenemos tu perfil</h1>
          <p className="mt-2 text-tinta-suave">Responde el cuestionario para ver tu rutina.</p>
          <Link href="/cuestionario" transitionTypes={["adelante"]} className="boton-holo mt-6 inline-block rounded-full px-6 py-3">
            Empezar el cuestionario
          </Link>
        </div>
      </div>
    );
  }
  // La key reinicia las elecciones de producto cuando cambia el presupuesto.
  return <RutinaParaPerfil key={String(perfil.presupuestoMaximo)} perfil={perfil} productos={productos} />;
}

function RutinaParaPerfil({ perfil, productos }: { perfil: Perfil; productos: readonly Producto[] }) {
  const rutina = useMemo(() => generarRutina(perfil, productos), [perfil, productos]);
  const [elecciones, setElecciones] = useState<Record<string, string>>({});
  const [presupuestoLibre, setPresupuestoLibre] = useState("");
  const [momento, setMomento] = useState<Momento>("manana");
  const [origen, setOrigen] = useState<Origen | null>(null);
  // Este componente solo se monta en el navegador (necesita el perfil guardado).
  const [revelando, setRevelando] = useState(hayRevelado);
  useEffect(olvidarRevelado, []);

  const cambiarMomento = (m: Momento, desde: Origen) => {
    if (m === momento) return;
    startTransition(() => {
      addTransitionType("horizonte");
      setOrigen(desde);
      setMomento(m);
    });
  };

  const terminarRevelado = () =>
    startTransition(() => {
      addTransitionType("neceser");
      setRevelando(false);
    });

  /** Va al paso; si es solo de noche (o de mañana), cambia antes de momento. */
  const irAlPaso = (pasoId: string) => {
    const momentos = rutina.pasos.find((p) => p.paso.id === pasoId)?.paso.momentos;
    const otro = momentos && !momentos.includes(momento) ? momentos[0] : undefined;
    if (otro) {
      setOrigen(null);
      setMomento(otro);
    }
    window.setTimeout(() => document.getElementById(`paso-${pasoId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const elegirProducto = (pasoId: string, productoId: string) =>
    startTransition(() => {
      addTransitionType("producto");
      setElecciones((prev) => ({ ...prev, [pasoId]: productoId }));
    });

  const cambiarPresupuesto = (presupuestoMaximo: number | null) => guardarPerfil({ ...perfil, presupuestoMaximo });

  // Coste real con los productos que ha elegido el usuario (cada producto cuenta una vez).
  const elegidos = rutina.pasos.map((item) => elegidoPara(item, elecciones)).filter((o) => o !== null);
  // En el orden en que se usan: primero la mañana y después lo que es solo de noche.
  const enOrden = [...new Set(MOMENTOS.flatMap((m) => pasosDelMomento(rutina, m)))];
  const piezas = enOrden.flatMap((item): PiezaNeceser[] => {
    const elegido = elegidoPara(item, elecciones);
    return elegido ? [{ pasoId: item.paso.id, titulo: item.paso.titulo, producto: elegido.producto }] : [];
  });
  const sinProducto = enOrden.filter((i) => !elegidoPara(i, elecciones)).map((i) => i.paso.titulo);
  const total = redondear(
    [...new Map(elegidos.map((o) => [o.producto.id, o.producto.precio.euros])).values()].reduce((s, x) => s + x, 0),
  );
  const presupuesto = rutina.coste.presupuesto;
  const pasado = presupuesto !== null && total > presupuesto;

  const avisos = [...rutina.avisos].sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === "importante" ? -1 : 1));

  const porcentajeGastado = presupuesto ? Math.min(100, (total / presupuesto) * 100) : 100;
  const pasosMomento = pasosDelMomento(rutina, momento);
  const paraCompartir = (m: Momento) =>
    pasosDelMomento(rutina, m).map((item) => {
      const producto = elegidoPara(item, elecciones)?.producto;
      return {
        titulo: item.paso.titulo,
        producto: producto ? `${producto.marca} ${producto.nombre}` : null,
        frecuencia: item.paso.frecuencia,
      };
    });

  return (
    <ViewTransition enter={TRANSICION_PAGINA} exit={TRANSICION_PAGINA} default="none">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <CieloNocturno noche={momento === "noche"} origen={origen} />
        {revelando && (
          <ViewTransition exit={{ neceser: "telon", default: "none" }} default="none">
            <NeceserAnimado piezas={piezas} onTerminar={terminarRevelado} />
          </ViewTransition>
        )}
        {/* Cabecera */}
        <div className="flex animate-aparecer flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-acento uppercase">Tu resultado</p>
            <h1 className="mt-1 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              Tu rutina <span className="texto-holo">personalizada</span>
            </h1>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              <span className="cristal rounded-full px-3 py-1">Piel {INFO_TIPO_PIEL[perfil.tipoPiel].nombre.toLowerCase()}</span>
              <span className="cristal rounded-full px-3 py-1">{ETIQUETA_EDAD[perfil.edad]} años</span>
              <span className="cristal rounded-full px-3 py-1">{rutina.pasos.length} pasos</span>
            </div>
          </div>
          <Link
            href="/cuestionario"
            transitionTypes={["atras"]}
            className="cristal rounded-full px-4 py-2 text-sm font-medium transition hover:-translate-y-0.5 hover:text-acento"
          >
            ↺ Cambiar mis respuestas
          </Link>
        </div>

        <TiraNeceser piezas={piezas} sinProducto={sinProducto} oculta={revelando} onIr={irAlPaso} />

        {/* Filtro de presupuesto */}
        <section
          className="cristal mt-8 animate-aparecer rounded-3xl p-5 [animation-delay:80ms] sm:p-6"
          aria-labelledby="titulo-presupuesto"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="titulo-presupuesto" className="font-display font-semibold">
              ¿Cuánto quieres gastar?
            </h2>
            <p className={`text-sm ${pasado ? "font-medium text-amber-700" : "text-tinta-suave"}`}>
              Total de la rutina:{" "}
              <span className="font-display text-2xl font-semibold text-tinta">≈ {formatearEuros(total)}</span>
              {presupuesto !== null && <> de {formatearEuros(presupuesto)}</>}
            </p>
          </div>
          {/* Medidor: cuánto del presupuesto se gasta */}
          <div
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-tinta/10"
            role="meter"
            aria-label="Parte del presupuesto que se gasta"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(porcentajeGastado)}
          >
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                pasado
                  ? "bg-[linear-gradient(90deg,#f59e0b,#ef4444)]"
                  : "bg-[linear-gradient(90deg,#ec4899,#8b5cf6,#3b82f6)] shadow-[0_0_14px_rgb(139_92_246/0.6)]"
              }`}
              style={{ width: `${porcentajeGastado}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {OPCIONES_PRESUPUESTO.map((o) => {
              const activo = presupuesto === o.valor && presupuestoLibre === "";
              return (
                <button
                  key={o.etiqueta}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => {
                    setPresupuestoLibre("");
                    cambiarPresupuesto(o.valor);
                  }}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition duration-300 ${
                    activo
                      ? "boton-holo"
                      : "border border-white/80 bg-white/60 hover:-translate-y-0.5 hover:bg-white hover:text-acento"
                  }`}
                >
                  {o.etiqueta}
                </button>
              );
            })}
            <form
              className="flex items-center gap-1 text-sm"
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(presupuestoLibre);
                if (n > 0) cambiarPresupuesto(n);
              }}
            >
              <input
                type="number"
                min={1}
                inputMode="numeric"
                placeholder="Otra"
                value={presupuestoLibre}
                onChange={(e) => setPresupuestoLibre(e.target.value)}
                className="w-20 rounded-full border border-white/80 bg-white/60 px-3 py-1.5 focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none"
                aria-label="Otra cantidad en euros"
              />
              <button
                type="submit"
                className="rounded-full border border-white/80 bg-white/60 px-3 py-1.5 font-medium hover:bg-white hover:text-acento"
              >
                Aplicar
              </button>
            </form>
          </div>
          {pasado && (
            <p className="mt-2 text-sm text-amber-700">
              Con los productos que has elegido te pasas del presupuesto. Prueba con otras opciones.
            </p>
          )}
          <p className="mt-3 text-xs text-tinta-suave">
            Es lo que cuesta comprar una vez todos los productos; la mayoría duran entre 1 y 3 meses. Precios orientativos.
          </p>
        </section>

        <GuardarRutina
          rutina={{
            perfil,
            pasos: rutina.pasos.map((item) => ({
              paso: item.paso.id,
              productoId: elegidoPara(item, elecciones)?.producto.id ?? null,
            })),
            totalEuros: total,
          }}
        />

        {/* Avisos */}
        {avisos.length > 0 && (
          <ul className="mt-6 space-y-3">
            {avisos.map((a, i) => (
              <li
                key={i}
                className={`cristal flex gap-3 rounded-2xl border-l-4 p-4 text-sm ${
                  a.nivel === "importante" ? "border-l-amber-400 text-amber-950" : "border-l-sky-400 text-sky-950"
                }`}
              >
                <span aria-hidden className="text-lg leading-none">
                  {a.nivel === "importante" ? "⚠️" : "💡"}
                </span>
                <span>{a.mensaje}</span>
              </li>
            ))}
          </ul>
        )}

        {/* Mañana y noche */}
        <div className="mt-12 flex flex-col items-center gap-3">
          <SelectorMomento momento={momento} onCambiar={cambiarMomento} />
          <p className="text-sm text-tinta-suave">Toca «¿Por qué?» en cada paso para ver la explicación.</p>
        </div>

        <ViewTransition key={momento} enter={TRANSICION_MOMENTO} exit={TRANSICION_MOMENTO} default="none">
          <section
            id="panel-momento"
            role="tabpanel"
            aria-labelledby={`pestana-${momento}`}
            className="relative mx-auto mt-8 max-w-3xl"
          >
            {/* Línea de tiempo que une los pasos */}
            <div
              aria-hidden
              className={`absolute top-4 bottom-4 left-[1.1rem] w-0.5 rounded-full sm:left-[1.35rem] ${
                momento === "manana"
                  ? "bg-[linear-gradient(180deg,#fbbf24,#f472b6,#a78bfa)]"
                  : "bg-[linear-gradient(180deg,#6d28d9,#3b82f6,#67d4ff)]"
              }`}
            />
            <ol className="space-y-5">
              {pasosMomento.map((item, i) => (
                <PasoCard
                  key={item.paso.id}
                  numero={i + 1}
                  momento={momento}
                  item={item}
                  elegido={elegidoPara(item, elecciones)}
                  onElegir={(productoId) => elegirProducto(item.paso.id, productoId)}
                  reglas={REGLAS_POR_ID}
                  tipoPiel={perfil.tipoPiel}
                  repetido={momento === "noche" && item.paso.momentos.includes("manana")}
                />
              ))}
            </ol>
          </section>
        </ViewTransition>

        {/* Para más adelante */}
        {rutina.pospuestos.length > 0 && (
          <section className="revelar mx-auto mt-12 max-w-3xl rounded-3xl border-2 border-dashed border-acento/25 superficie-clara bg-white/40 p-6 backdrop-blur">
            <h2 className="font-display font-semibold">🔭 Para más adelante</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {rutina.pospuestos.map(({ paso, motivo }) => (
                <li key={paso.id}>
                  <span className="font-medium">{paso.titulo}</span>{" "}
                  <span className="text-tinta-suave">
                    —{" "}
                    {motivo === "presupuesto"
                      ? "no cabe en tu presupuesto actual; súbelo para verlo."
                      : "añádelo cuando tu piel se haya acostumbrado a lo anterior (2-4 semanas)."}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <CompartirRutina rutina={{ manana: paraCompartir("manana"), noche: paraCompartir("noche") }} />
      </div>
    </ViewTransition>
  );
}
