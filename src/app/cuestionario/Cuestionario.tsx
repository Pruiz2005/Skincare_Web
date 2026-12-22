"use client";

import { useRouter } from "next/navigation";
import { addTransitionType, startTransition, useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { EVENTO_REINICIAR_TEST } from "@/components/EnlaceTest";
import { EsferaPiel } from "@/components/EsferaPiel";
import { Opcion } from "@/components/Opcion";
import {
  ETIQUETA_EDAD,
  ETIQUETA_OBJETIVO,
  ETIQUETA_PROBLEMA,
  INFO_EXPERIENCIA,
  INFO_TIPO_PIEL,
} from "@/lib/dominio/etiquetas";
import {
  EXPERIENCIAS_ACTIVOS,
  OBJETIVOS,
  PROBLEMAS,
  RANGOS_EDAD,
  TIPOS_PIEL,
  type ExperienciaActivos,
  type Objetivo,
  type Perfil,
  type Problema,
  type RangoEdad,
  type TipoPiel,
} from "@/lib/dominio/perfil";
import { guardarPerfil } from "@/lib/perfil-guardado";
import { pedirRevelado } from "@/lib/revelar-rutina";
import { OPCIONES_PRESUPUESTO } from "@/lib/presupuestos";

interface Borrador {
  edad?: RangoEdad;
  tipoPiel?: TipoPiel;
  problemas: Problema[];
  objetivos: Objetivo[];
  embarazoOLactancia?: boolean;
  isotretinoinaOral?: boolean;
  usaMaquillaje?: boolean;
  experienciaActivos?: ExperienciaActivos;
  /** undefined = aún sin elegir; null = sin límite. */
  presupuestoMaximo?: number | null;
}

function aPerfil(b: Borrador): Perfil | null {
  if (
    !b.edad ||
    !b.tipoPiel ||
    b.embarazoOLactancia === undefined ||
    b.isotretinoinaOral === undefined ||
    b.usaMaquillaje === undefined ||
    !b.experienciaActivos ||
    b.presupuestoMaximo === undefined
  ) {
    return null;
  }
  return {
    edad: b.edad,
    tipoPiel: b.tipoPiel,
    problemas: b.problemas,
    objetivos: b.objetivos,
    embarazoOLactancia: b.embarazoOLactancia,
    isotretinoinaOral: b.isotretinoinaOral,
    usaMaquillaje: b.usaMaquillaje,
    experienciaActivos: b.experienciaActivos,
    presupuestoMaximo: b.presupuestoMaximo,
  };
}

function alternar<T>(lista: readonly T[], valor: T): T[] {
  return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor];
}

// Iconos decorativos de cada opción (solo interfaz).
const ICONO_TIPO_PIEL: Record<TipoPiel, string> = { seca: "🏜️", normal: "😌", mixta: "🌗", grasa: "💧", sensible: "🌸" };
const ICONO_PROBLEMA: Record<Problema, string> = {
  acne: "🔴",
  manchas: "🟤",
  rojeces: "🌡️",
  arrugas: "〰️",
  deshidratacion: "🥀",
  poros: "🔍",
  textura: "🪨",
};
const ICONO_OBJETIVO: Record<Objetivo, string> = {
  "prevenir-envejecimiento": "🛡️",
  luminosidad: "✨",
  "controlar-brillos": "🎯",
  "calmar-piel": "🍃",
  "rutina-sencilla": "⚡",
};
const ICONO_EXPERIENCIA: Record<ExperienciaActivos, string> = { ninguna: "🌱", algo: "🌿", avanzada: "🌳" };
const ICONOS_PRESUPUESTO = ["€", "€€", "€€€", "€€€€", "∞"] as const;

/** Pausa antes de pasar solo a la siguiente pregunta, para que se vea la opción elegida. */
const PAUSA_AVANCE_MS = 380;

function SiNo({ valor, onChange }: { valor: boolean | undefined; onChange: (v: boolean) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Opcion titulo="Sí" icono="✓" seleccionada={valor === true} onClick={() => onChange(true)} />
      <Opcion titulo="No" icono="✕" seleccionada={valor === false} onClick={() => onChange(false)} />
    </div>
  );
}

function Pregunta({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-display text-xl font-semibold tracking-tight text-tinta sm:text-2xl">{titulo}</legend>
      {ayuda && <p className="-mt-1 text-sm text-tinta-suave">{ayuda}</p>}
      <div className="pt-2">{children}</div>
    </fieldset>
  );
}

export function Cuestionario() {
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [b, setB] = useState<Borrador>({ problemas: [], objetivos: [] });
  const [presupuestoLibre, setPresupuestoLibre] = useState("");

  const tarjeta = useRef<HTMLDivElement>(null);
  const gota = useRef<{ x: number; y: number } | null>(null);
  const avance = useRef(0);

  // Next conserva esta página al salir de ella. Al irse, o al pulsar «Hacer el test»
  // estando ya aquí, el test vuelve a la primera pregunta. Las respuestas siguen
  // marcadas, para poder cambiar solo alguna.
  useLayoutEffect(() => {
    const alPrincipio = () => {
      window.clearTimeout(avance.current);
      setPaso(0);
    };
    const reiniciar = () => {
      alPrincipio();
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener(EVENTO_REINICIAR_TEST, reiniciar);
    return () => {
      window.removeEventListener(EVENTO_REINICIAR_TEST, reiniciar);
      alPrincipio();
    };
  }, []);

  // Cada pregunta empieza arriba. La gota se coloca después de subir, para que siga
  // saliendo de donde se pulsó.
  const pasoVisto = useRef(paso);
  useLayoutEffect(() => {
    if (pasoVisto.current === paso) return;
    pasoVisto.current = paso;
    window.scrollTo({ top: 0, behavior: "instant" });
    const marco = tarjeta.current?.getBoundingClientRect();
    if (!gota.current || !marco) return;
    const raiz = document.documentElement.style;
    raiz.setProperty("--gota-x", `${Math.round(gota.current.x - marco.left)}px`);
    raiz.setProperty("--gota-y", `${Math.round(gota.current.y - marco.top)}px`);
  }, [paso]);

  /** Recuerda en qué punto de la pantalla está el botón pulsado: de ahí sale la gota. */
  const marcarGota = (e: React.MouseEvent) => {
    const boton = e.target instanceof Element ? e.target.closest("button") : null;
    if (!boton) return;
    const caja = boton.getBoundingClientRect();
    gota.current = { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 };
  };

  const actualizar = (cambios: Partial<Borrador>) => setB((prev) => ({ ...prev, ...cambios }));

  /** Cambia de pregunta con una transición que se desliza en la dirección del avance. */
  const irA = (destino: number, direccion: "adelante" | "atras") =>
    startTransition(() => {
      addTransitionType(direccion);
      setPaso(destino);
    });
  /** En las preguntas de una sola respuesta, pasa a la siguiente tras elegir. */
  const avanzarSolo = () => {
    window.clearTimeout(avance.current);
    avance.current = window.setTimeout(() => irA(paso + 1, "adelante"), PAUSA_AVANCE_MS);
  };

  const pasos: { titulo: string; completo: boolean; contenido: React.ReactNode }[] = [
    {
      titulo: "Tu edad",
      completo: b.edad !== undefined,
      contenido: (
        <Pregunta titulo="¿Cuántos años tienes?" ayuda="Las necesidades de la piel cambian por etapas.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {RANGOS_EDAD.map((e) => (
              <Opcion
                key={e}
                titulo={ETIQUETA_EDAD[e]}
                seleccionada={b.edad === e}
                onClick={() => {
                  actualizar({ edad: e });
                  avanzarSolo();
                }}
              />
            ))}
          </div>
        </Pregunta>
      ),
    },
    {
      titulo: "Tu tipo de piel",
      completo: b.tipoPiel !== undefined,
      contenido: (
        <Pregunta
          titulo="¿Cómo es tu piel?"
          ayuda="Truco: lávate la cara, no te pongas nada y fíjate en cómo está al cabo de una hora."
        >
          <div className="space-y-3">
            {TIPOS_PIEL.map((t) => (
              <Opcion
                key={t}
                titulo={INFO_TIPO_PIEL[t].nombre}
                pista={INFO_TIPO_PIEL[t].pista}
                icono={ICONO_TIPO_PIEL[t]}
                seleccionada={b.tipoPiel === t}
                onClick={() => {
                  actualizar({ tipoPiel: t });
                  avanzarSolo();
                }}
              />
            ))}
          </div>
        </Pregunta>
      ),
    },
    {
      titulo: "Lo que te preocupa",
      completo: true,
      contenido: (
        <Pregunta titulo="¿Qué te gustaría mejorar?" ayuda="Elige todas las que quieras, o ninguna.">
          <div className="grid gap-3 sm:grid-cols-2">
            {PROBLEMAS.map((p) => (
              <Opcion
                key={p}
                modo="checkbox"
                titulo={ETIQUETA_PROBLEMA[p]}
                icono={ICONO_PROBLEMA[p]}
                seleccionada={b.problemas.includes(p)}
                onClick={() => actualizar({ problemas: alternar(b.problemas, p) })}
              />
            ))}
          </div>
        </Pregunta>
      ),
    },
    {
      titulo: "Tus objetivos",
      completo: true,
      contenido: (
        <Pregunta titulo="¿Y qué buscas en tu rutina?" ayuda="Opcional: elige las que quieras.">
          <div className="grid gap-3 sm:grid-cols-2">
            {OBJETIVOS.map((o) => (
              <Opcion
                key={o}
                modo="checkbox"
                titulo={ETIQUETA_OBJETIVO[o]}
                icono={ICONO_OBJETIVO[o]}
                seleccionada={b.objetivos.includes(o)}
                onClick={() => actualizar({ objetivos: alternar(b.objetivos, o) })}
              />
            ))}
          </div>
        </Pregunta>
      ),
    },
    {
      titulo: "Tu situación",
      completo:
        b.embarazoOLactancia !== undefined &&
        b.isotretinoinaOral !== undefined &&
        b.usaMaquillaje !== undefined &&
        b.experienciaActivos !== undefined,
      contenido: (
        <div className="space-y-8">
          <Pregunta titulo="¿Estás embarazada o en periodo de lactancia?" ayuda="Algunos ingredientes se evitan por precaución.">
            <SiNo valor={b.embarazoOLactancia} onChange={(v) => actualizar({ embarazoOLactancia: v })} />
          </Pregunta>
          <Pregunta titulo="¿Tomas isotretinoína oral ahora mismo?" ayuda="Pastillas para el acné con receta (por ejemplo, Roacután).">
            <SiNo valor={b.isotretinoinaOral} onChange={(v) => actualizar({ isotretinoinaOral: v })} />
          </Pregunta>
          <Pregunta titulo="¿Usas maquillaje a diario?">
            <SiNo valor={b.usaMaquillaje} onChange={(v) => actualizar({ usaMaquillaje: v })} />
          </Pregunta>
          <Pregunta titulo="¿Has usado antes retinol, ácidos o vitamina C?">
            <div className="space-y-3">
              {EXPERIENCIAS_ACTIVOS.map((e) => (
                <Opcion
                  key={e}
                  titulo={INFO_EXPERIENCIA[e].nombre}
                  pista={INFO_EXPERIENCIA[e].pista}
                  icono={ICONO_EXPERIENCIA[e]}
                  seleccionada={b.experienciaActivos === e}
                  onClick={() => actualizar({ experienciaActivos: e })}
                />
              ))}
            </div>
          </Pregunta>
        </div>
      ),
    },
    {
      titulo: "Tu presupuesto",
      completo: b.presupuestoMaximo !== undefined,
      contenido: (
        <Pregunta
          titulo="¿Cuánto quieres gastar en total?"
          ayuda="Es lo que costaría comprar todos los productos de la rutina. Lo podrás cambiar después."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {OPCIONES_PRESUPUESTO.map((o, i) => (
              <Opcion
                key={o.etiqueta}
                titulo={o.etiqueta}
                pista={o.pista}
                icono={ICONOS_PRESUPUESTO[i]}
                seleccionada={presupuestoLibre === "" && b.presupuestoMaximo === o.valor}
                onClick={() => {
                  setPresupuestoLibre("");
                  actualizar({ presupuestoMaximo: o.valor });
                }}
              />
            ))}
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-tinta-suave">
            Otra cantidad:
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={presupuestoLibre}
              onChange={(e) => {
                setPresupuestoLibre(e.target.value);
                const n = Number(e.target.value);
                actualizar({ presupuestoMaximo: e.target.value !== "" && n > 0 ? n : undefined });
              }}
              className="cristal w-28 rounded-full px-4 py-2 text-tinta focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none"
              placeholder="€"
            />
            €
          </label>
        </Pregunta>
      ),
    },
  ];

  const actual = pasos[paso];
  if (!actual) return null;
  const ultimo = paso === pasos.length - 1;

  const siguiente = () => {
    if (!ultimo) {
      irA(paso + 1, "adelante");
      return;
    }
    const perfil = aPerfil(b);
    if (!perfil) return;
    guardarPerfil(perfil);
    pedirRevelado();
    router.push("/rutina", { transitionTypes: ["adelante"] });
  };

  return (
    <ViewTransition
      enter={{ adelante: "adelante", atras: "atras", default: "none" }}
      exit={{ adelante: "adelante", atras: "atras", default: "none" }}
      default="none"
    >
      <div className="mx-auto max-w-2xl px-4 py-6 sm:py-10" onClickCapture={marcarGota}>
        <div className="mb-4 flex justify-center">
          <EsferaPiel tipoPiel={b.tipoPiel} problemas={b.problemas} objetivos={b.objetivos} />
        </div>
        {/* Progreso: un segmento por pregunta */}
        <div className="mb-8">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium text-tinta">{actual.titulo}</span>
            <span className="font-mono text-xs text-tinta-suave">
              {String(paso + 1).padStart(2, "0")} / {String(pasos.length).padStart(2, "0")}
            </span>
          </div>
          <div
            className="mt-3 flex gap-1.5"
            role="progressbar"
            aria-label="Progreso del cuestionario"
            aria-valuenow={paso + 1}
            aria-valuemin={1}
            aria-valuemax={pasos.length}
          >
            {pasos.map((p, i) => (
              <div key={p.titulo} className="h-1.5 flex-1 overflow-hidden rounded-full bg-tinta/10">
                <div
                  className={`h-full rounded-full bg-[linear-gradient(90deg,#ec4899,#8b5cf6,#3b82f6)] transition-all duration-500 ease-out ${
                    i === paso ? "shadow-[0_0_12px_rgb(139_92_246/0.8)]" : ""
                  }`}
                  style={{ width: i <= paso ? "100%" : "0%" }}
                />
              </div>
            ))}
          </div>
        </div>

        <ViewTransition
          key={paso}
          enter={{ adelante: "gota", atras: "atras", default: "none" }}
          exit={{ adelante: "gota", atras: "atras", default: "none" }}
          default="none"
        >
          <div ref={tarjeta} className="cristal rounded-[2rem] p-5 sm:p-8">
            {actual.contenido}
          </div>
        </ViewTransition>

        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={() => irA(paso - 1, "atras")}
            disabled={paso === 0}
            className="rounded-full px-5 py-2.5 font-medium text-tinta-suave transition hover:text-acento disabled:invisible"
          >
            ← Atrás
          </button>
          <button
            type="button"
            onClick={siguiente}
            disabled={!actual.completo}
            className="boton-holo rounded-full px-7 py-3"
          >
            {ultimo ? "✨ Ver mi rutina" : "Siguiente →"}
          </button>
        </div>
      </div>
    </ViewTransition>
  );
}
