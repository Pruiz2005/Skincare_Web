import Link from "next/link";
import { ViewTransition } from "react";
import { Contador } from "@/components/Contador";
import { ESTUDIOS } from "@/data/evidencia";
import { PRODUCTOS } from "@/data/productos";
import { REGLAS } from "@/lib/motor/reglas";

const CIFRAS = [
  { valor: REGLAS.length, texto: "reglas explicadas, cada una con su porqué" },
  { valor: ESTUDIOS.length, texto: "estudios científicos revisados" },
  { valor: PRODUCTOS.length, texto: "productos que puedes comprar en España" },
];

const PASOS = [
  {
    icono: "✦",
    titulo: "Cuéntanos sobre tu piel",
    texto: "Unas preguntas rápidas: edad, tipo de piel, lo que te preocupa y cuánto quieres gastar.",
  },
  {
    icono: "◎",
    titulo: "Aplicamos la ciencia",
    texto: "Tus respuestas pasan por reglas basadas en estudios y en el consenso de dermatólogos.",
  },
  {
    icono: "☾",
    titulo: "Recibe tu rutina",
    texto: "Mañana y noche, paso a paso, con productos reales que caben en tu presupuesto.",
  },
];

const PUNTOS = [
  {
    icono: "🔬",
    titulo: "Basada en evidencia",
    texto: "Cada recomendación sale de una regla con su explicación y sus estudios científicos, para que sepas por qué.",
  },
  {
    icono: "🧴",
    titulo: "Productos que reconoces",
    texto: "Te enseñamos productos concretos de farmacia, supermercado o perfumería en España.",
  },
  {
    icono: "💶",
    titulo: "A tu presupuesto",
    texto: "Tú eliges cuánto quieres gastar y ajustamos la rutina para que lo importante quepa.",
  },
];

const ETIQUETAS_FLOTANTES = [
  { texto: "☀️ Mañana", clase: "top-[6%] left-[2%]", retraso: "0s" },
  { texto: "Niacinamida", clase: "top-[20%] right-0", retraso: "-2s" },
  { texto: "SPF 50+", clase: "bottom-[26%] left-0", retraso: "-4s" },
  { texto: "🌙 Noche", clase: "bottom-[4%] right-[8%]", retraso: "-1s" },
  { texto: "Ceramidas", clase: "top-[56%] right-0", retraso: "-5s" },
];

/** Composición decorativa: una esfera de cristal iridiscente con etiquetas que flotan alrededor. */
function EsferaHolo() {
  return (
    <div aria-hidden className="relative mx-auto aspect-square w-full max-w-[26rem]">
      <div className="absolute inset-[6%] animate-girar-lento rounded-full bg-[conic-gradient(from_0deg,var(--color-holo-rosa),var(--color-holo-lila),var(--color-holo-cielo),var(--color-holo-menta),var(--color-holo-rosa))] opacity-70 blur-2xl" />
      <div className="absolute inset-[14%] rounded-full border border-white/80 bg-white/30 shadow-[inset_0_-30px_60px_rgb(167_139_250/0.35),inset_0_20px_40px_rgb(255_255_255/0.9),0_30px_80px_-20px_rgb(124_58_237/0.45)] backdrop-blur-md" />
      <div className="absolute inset-[22%] animate-girar-lento rounded-full border border-dashed border-acento/25 [animation-direction:reverse]" />
      <div className="absolute top-[22%] left-[28%] h-[18%] w-[26%] rotate-[-25deg] rounded-full bg-white/80 blur-md" />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-display text-6xl font-semibold texto-holo sm:text-7xl">AM·PM</span>
      </div>
      {ETIQUETAS_FLOTANTES.map((e) => (
        <span
          key={e.texto}
          className={`cristal absolute animate-flotar rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap ${e.clase}`}
          style={{ animationDelay: e.retraso }}
        >
          {e.texto}
        </span>
      ))}
    </div>
  );
}

export default function Inicio() {
  return (
    <ViewTransition
      enter={{ adelante: "adelante", atras: "atras", default: "none" }}
      exit={{ adelante: "adelante", atras: "atras", default: "none" }}
      default="none"
    >
      <div className="mx-auto max-w-5xl px-4">
        {/* Portada */}
        <section className="grid items-center gap-12 overflow-x-clip pt-14 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div className="animate-aparecer">
            <p className="cristal inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium">
              <span className="h-2 w-2 animate-latido rounded-full bg-acento" />
              Rutina de mañana y noche · gratis
            </p>
            <h1 className="mt-5 font-display text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
              Tu piel, <span className="texto-holo">descodificada</span> por la ciencia
            </h1>
            <p className="mt-5 max-w-xl text-lg text-tinta-suave">
              Responde unas preguntas (2 minutos) y te proponemos qué usar por la mañana y por la noche, explicado sin
              tecnicismos y con productos reales que puedes comprar en España.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/cuestionario"
                transitionTypes={["adelante"]}
                className="boton-holo rounded-full px-7 py-3.5 text-base"
              >
                Descubre tu rutina →
              </Link>
              <a href="#como-funciona" className="text-sm font-medium text-tinta-suave underline-offset-4 hover:text-acento hover:underline">
                ¿Cómo funciona?
              </a>
            </div>
          </div>
          <div className="animate-aparecer [animation-delay:150ms]">
            <EsferaHolo />
          </div>
        </section>

        {/* Cifras */}
        <section aria-label="La app en cifras" className="revelar grid gap-4 sm:grid-cols-3">
          {CIFRAS.map((c) => (
            <div key={c.texto} className="cristal rounded-3xl p-6 text-center">
              <p className="font-display text-5xl font-semibold texto-holo">
                <Contador valor={c.valor} />
              </p>
              <p className="mt-2 text-sm text-tinta-suave">{c.texto}</p>
            </div>
          ))}
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="scroll-mt-24 py-24">
          <h2 className="revelar text-center font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Tres pasos, <span className="texto-holo">cero complicaciones</span>
          </h2>
          <ol className="relative mt-12 grid gap-6 sm:grid-cols-3">
            <div
              aria-hidden
              className="absolute top-8 right-[16%] left-[16%] hidden h-px bg-[linear-gradient(90deg,var(--color-holo-rosa),var(--color-holo-lila),var(--color-holo-cielo))] sm:block"
            />
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="revelar relative text-center">
                <span className="borde-holo relative mx-auto flex h-16 w-16 items-center justify-center rounded-full font-display text-2xl text-acento">
                  {p.icono}
                </span>
                <p className="mt-4 text-xs font-semibold tracking-widest text-acento uppercase">Paso {i + 1}</p>
                <h3 className="mt-1 font-display text-lg font-semibold">{p.titulo}</h3>
                <p className="mt-2 text-sm text-tinta-suave">{p.texto}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Por qué */}
        <section className="grid gap-4 sm:grid-cols-3">
          {PUNTOS.map((p) => (
            <div
              key={p.titulo}
              className="revelar group cristal rounded-3xl p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_-12px_rgb(124_58_237/0.35)]"
            >
              <span
                aria-hidden
                className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/80 text-2xl shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
              >
                {p.icono}
              </span>
              <h2 className="mt-4 font-display font-semibold">{p.titulo}</h2>
              <p className="mt-2 text-sm text-tinta-suave">{p.texto}</p>
            </div>
          ))}
        </section>

        {/* Llamada final */}
        <section className="revelar py-24">
          <div className="relative overflow-hidden rounded-[2rem] p-10 text-center text-white sm:p-14">
            <div
              aria-hidden
              className="absolute inset-0 -z-10 animate-holo bg-[linear-gradient(110deg,#ec4899,#8b5cf6,#3b82f6,#8b5cf6,#ec4899)] bg-[length:300%_100%]"
            />
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">¿Te animas a conocer tu piel?</h2>
            <p className="mx-auto mt-3 max-w-lg text-white/85">
              Sin registro obligatorio. Tus datos de salud nunca salen de tu navegador.
            </p>
            <Link
              href="/cuestionario"
              transitionTypes={["adelante"]}
              className="mt-8 inline-block rounded-full bg-white px-7 py-3.5 font-semibold text-acento shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl"
            >
              Empezar ahora →
            </Link>
          </div>
        </section>
      </div>
    </ViewTransition>
  );
}
