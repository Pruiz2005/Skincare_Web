import type { Metadata } from "next";
import { Geist, Geist_Mono, Sora } from "next/font/google";
import Link from "next/link";
import { AvisoPrueba } from "@/components/AvisoPrueba";
import { EnlaceTest } from "@/components/EnlaceTest";
import { FondoAurora } from "@/components/FondoAurora";
import { VERSION_PRUEBA } from "@/lib/version-prueba";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Tipografía de los títulos: geométrica y actual. */
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tu rutina de skincare con evidencia",
  description:
    "Recomendaciones de rutina de mañana y noche según tu edad, tipo de piel, problemas y presupuesto, con productos que puedes comprar en España.",
  // Sin robots.txt que bloquee el rastreo: los buscadores tienen que poder leer esta etiqueta.
  robots: VERSION_PRUEBA ? { index: false, follow: false } : undefined,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} ${sora.variable} h-full antialiased`}>
      <body className="relative flex min-h-full flex-col font-sans">
        <FondoAurora />
        <AvisoPrueba />
        <header className="cabecera sticky top-0 z-50" style={{ viewTransitionName: "cabecera" }}>
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" transitionTypes={["atras"]} className="group flex items-center gap-2 font-display font-semibold tracking-tight">
              <span
                aria-hidden
                className="h-5 w-5 rounded-full bg-[conic-gradient(from_0deg,var(--color-holo-rosa),var(--color-holo-lila),var(--color-holo-cielo),var(--color-holo-menta),var(--color-holo-rosa))] shadow-[0_0_16px_rgb(167_139_250/0.7)] transition-transform duration-700 group-hover:rotate-180"
              />
              <span className="max-[359px]:sr-only">
                piel<span className="texto-holo">·</span>evidencia
              </span>
            </Link>
            <nav aria-label="Principal" className="flex items-center gap-3 sm:gap-5">
              <Link href="/asistente" transitionTypes={["adelante"]} className="text-sm font-medium text-tinta-suave underline-offset-4 hover:text-acento hover:underline">
                Asistente
              </Link>
              <EnlaceTest />
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="px-3 pb-3">
          <div className="cristal mx-auto max-w-5xl space-y-1 rounded-3xl px-5 py-4 text-xs text-tinta-suave">
            <p className="font-medium text-tinta">
              Esta web ofrece información general y no sustituye la consulta con un dermatólogo o farmacéutico.
            </p>
            <p>
              Fotos e ingredientes de productos:{" "}
              <a className="underline hover:text-acento" href="https://world.openbeautyfacts.org" target="_blank" rel="noreferrer">
                Open Beauty Facts
              </a>{" "}
              (imágenes CC BY-SA 3.0, algunas con el fondo recortado; datos ODbL) o, si no tiene la ficha completa, la web oficial de la marca. No
              tenemos relación comercial con ninguna marca.
            </p>
            <p>
              Opiniones de clientes:{" "}
              <a
                className="underline hover:text-acento"
                href="https://www.kaggle.com/datasets/nadyinky/sephora-products-and-skincare-reviews"
                target="_blank"
                rel="noreferrer"
              >
                Sephora Products and Skincare Reviews
              </a>{" "}
              (Nady Inky, Kaggle, CC BY 4.0), fragmentos de reseñas de Sephora EE. UU., traducidos por nosotros. No son evidencia
              científica.
            </p>
            <p>
              <Link className="underline hover:text-acento" href="/privacidad">
                Privacidad
              </Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
