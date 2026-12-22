import Image from "next/image";
import { RECORTES } from "@/data/recortes";

interface Momento {
  clase: "viaje-dia" | "viaje-noche";
  titulo: string;
  texto: string;
  productos: readonly { id: string; etiqueta: string; giro: number }[];
}

const MOMENTOS: readonly Momento[] = [
  {
    clase: "viaje-dia",
    titulo: "Por la mañana, protege",
    texto: "Limpia, hidrata y termina siempre con protector solar.",
    productos: [
      { id: "bioderma-sebium-gel", etiqueta: "Limpiar", giro: -7 },
      { id: "babaria-vitamina-c", etiqueta: "Vitamina C", giro: 2 },
      { id: "cosrx-aloe-sun", etiqueta: "Protector solar", giro: 8 },
    ],
  },
  {
    clase: "viaje-noche",
    titulo: "Por la noche, repara",
    texto: "Desmaquilla, limpia y deja que los tratamientos hagan su trabajo.",
    productos: [
      { id: "garnier-micelar-todo-en-1", etiqueta: "Desmaquillar", giro: -8 },
      { id: "vichy-liftactiv-retinol", etiqueta: "Retinol", giro: 2 },
      { id: "the-ordinary-nmf", etiqueta: "Hidratar", giro: 7 },
    ],
  },
];

/**
 * Escena fija de la portada: al bajar, el sol se pone, sale la luna y los
 * productos de la mañana dejan paso a los de la noche. La animación avanza
 * con el scroll (MotorScroll y globals.css); con movimiento reducido, los dos
 * momentos se ven uno debajo del otro.
 */
export function DiaYNoche() {
  return (
    <section aria-label="Tu rutina, de la mañana a la noche" className="viaje">
      <div className="viaje-escena">
        <div aria-hidden className="viaje-cielo-noche absolute inset-0 bg-[linear-gradient(180deg,#140d38,#2a1b6b_55%,#7a4bb8)]" />
        <div aria-hidden className="viaje-sol absolute top-[10%] left-[8%] h-24 w-24 rounded-full bg-[radial-gradient(circle_at_40%_40%,#fffbe6,#fde68a_45%,#fb923c)] shadow-[0_0_110px_40px_rgb(253_186_116/0.55)] sm:top-[16%] sm:h-44 sm:w-44" />
        <div aria-hidden className="viaje-luna absolute top-[12%] right-[8%] h-24 w-24 rounded-full bg-[radial-gradient(circle_at_35%_35%,#fffdf2,#e9dcff_60%,#b9a3f5)] shadow-[0_0_90px_26px_rgb(233_220_255/0.4)] sm:h-36 sm:w-36" />
        {MOMENTOS.map((m) => (
          <div key={m.clase} className={`viaje-momento ${m.clase}`}>
            <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">{m.titulo}</h2>
            <p className="mx-auto mt-3 max-w-md">{m.texto}</p>
            <ul className="mt-8 flex items-end justify-center gap-5 sm:gap-14">
              {m.productos.map((p, i) => {
                const foto = RECORTES[p.id];
                return (
                  foto && (
                    <li key={p.id} className={`viaje-producto viaje-producto-${i + 1}`}>
                      <Image
                        src={foto.src}
                        alt=""
                        width={foto.ancho}
                        height={foto.alto}
                        className="mx-auto h-40 w-auto drop-shadow-[0_22px_20px_rgb(40_10_90/0.35)] sm:h-64"
                        style={{ rotate: `${p.giro}deg` }}
                      />
                      <span className="mt-5 block text-xs font-semibold sm:text-sm">{p.etiqueta}</span>
                    </li>
                  )
                );
              })}
            </ul>
          </div>
        ))}
        <p className="viaje-nota">Son ejemplos del catálogo: los tuyos dependen de tus respuestas.</p>
      </div>
    </section>
  );
}
