import Link from "next/link";

const PUNTOS = [
  {
    titulo: "Basada en evidencia",
    texto: "Cada recomendación sale de una regla con su explicación y sus estudios científicos, para que sepas por qué.",
  },
  {
    titulo: "Productos que reconoces",
    texto: "Te enseñamos productos concretos con foto, de farmacia, supermercado o perfumería en España.",
  },
  {
    titulo: "A tu presupuesto",
    texto: "Tú eliges cuánto quieres gastar y ajustamos la rutina para que lo importante quepa.",
  },
];

export default function Inicio() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16">
      <section className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-wide text-rose-600">Rutina de mañana y noche</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
          Una rutina de skincare pensada para tu piel, explicada sin tecnicismos
        </h1>
        <p className="mt-4 text-lg text-stone-600">
          Responde unas preguntas sobre tu piel (2 minutos) y te proponemos qué usar por la mañana y por la noche, con
          productos reales que puedes comprar en España.
        </p>
        <Link
          href="/cuestionario"
          className="mt-8 inline-block rounded-full bg-rose-600 px-6 py-3 font-medium text-white shadow-sm hover:bg-rose-700"
        >
          Empezar el cuestionario
        </Link>
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        {PUNTOS.map((p) => (
          <div key={p.titulo} className="rounded-2xl border border-stone-200 bg-white p-5">
            <h2 className="font-semibold text-stone-900">{p.titulo}</h2>
            <p className="mt-2 text-sm text-stone-600">{p.texto}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
