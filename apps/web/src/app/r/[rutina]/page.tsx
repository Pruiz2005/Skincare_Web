import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FotoProducto } from "@/components/rutina/FotoProducto";
import { obtenerCatalogo } from "@/lib/datos/catalogo-servidor";
import { ETIQUETA_MOMENTO } from "@/lib/dominio/etiquetas";
import type { CategoriaPaso, Momento } from "@/lib/dominio/rutina";
import { descodificarRutina } from "@/lib/enlace-rutina";

const TITULO = "Mi rutina de skincare";
const MOMENTOS: readonly { id: Momento; icono: string }[] = [
  { id: "manana", icono: "☀️" },
  { id: "noche", icono: "🌙" },
];
const PASO: Record<CategoriaPaso, string> = {
  desmaquillante: "Desmaquillante",
  limpiador: "Limpiador",
  serum: "Sérum",
  tratamiento: "Tratamiento",
  exfoliante: "Exfoliante",
  hidratante: "Hidratante",
  fotoprotector: "Protector solar",
};

export async function generateMetadata({ params }: PageProps<"/r/[rutina]">): Promise<Metadata> {
  const { productos } = await obtenerCatalogo();
  const rutina = descodificarRutina((await params).rutina, productos);
  const marcas = rutina ? [...new Set([...rutina.manana, ...rutina.noche].map((p) => p.marca))].join(", ") : "";
  const description = `Mira qué uso por la mañana y por la noche${marcas ? `: ${marcas}` : ""}. Haz el test y descubre la tuya.`;
  return {
    title: TITULO,
    description,
    // Es la rutina de una persona: no debe salir en buscadores, ni siquiera cuando acabe la versión de prueba.
    robots: { index: false, follow: false },
    openGraph: { title: TITULO, description, type: "website", locale: "es_ES" },
    twitter: { card: "summary_large_image" },
  };
}

async function Contenido({ params }: { params: Promise<{ rutina: string }> }) {
  const { productos } = await obtenerCatalogo();
  const rutina = descodificarRutina((await params).rutina, productos);
  if (!rutina) {
    return (
      <p className="cristal mt-8 rounded-3xl p-6">
        Este enlace no es válido o está incompleto. Pide a quien te lo envió que lo comparta otra vez.
      </p>
    );
  }
  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2">
      {MOMENTOS.filter((m) => rutina[m.id].length > 0).map((m) => (
        <section key={m.id} aria-labelledby={`compartida-${m.id}`} className="cristal rounded-3xl p-5 sm:p-6">
          <h2 id={`compartida-${m.id}`} className="font-display text-xl font-semibold">
            <span aria-hidden>{m.icono}</span> {ETIQUETA_MOMENTO[m.id]}
          </h2>
          <ol className="mt-4 space-y-4">
            {rutina[m.id].map((p) => (
              <li key={p.id} className="flex items-center gap-4">
                <div className="shrink-0">
                  <FotoProducto producto={p} tamano={80} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-tinta-suave">{PASO[p.categoria]}</p>
                  <p className="text-sm font-medium text-acento">{p.marca}</p>
                  <p className="font-display leading-snug font-semibold">{p.nombre}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** Rutina que alguien ha compartido. Todo sale del enlace: no se guarda nada. */
export default function PaginaCompartida({ params }: PageProps<"/r/[rutina]">) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <p className="text-xs font-semibold tracking-widest text-acento uppercase">Te han compartido</p>
      <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        Una <span className="texto-holo">rutina de skincare</span>
      </h1>
      <Suspense fallback={<p className="mt-8 text-tinta-suave">Abriendo el neceser…</p>}>
        <Contenido params={params} />
      </Suspense>
      <section className="cristal mt-8 rounded-3xl p-6 text-center sm:p-8">
        <h2 className="font-display text-2xl font-semibold tracking-tight">¿Y la tuya?</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-tinta-suave">
          Esta rutina está pensada para la piel de otra persona. Algunos productos, como los que llevan retinol, no son para
          todo el mundo; por ejemplo, se evitan en el embarazo. Haz el test para ver qué te conviene a ti.
        </p>
        <Link href="/cuestionario" transitionTypes={["adelante"]} className="boton-holo mt-5 inline-block rounded-full px-7 py-3">
          Descubre tu rutina →
        </Link>
      </section>
    </div>
  );
}
