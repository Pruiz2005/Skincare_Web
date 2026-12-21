import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tu rutina de skincare con evidencia",
  description:
    "Recomendaciones de rutina de mañana y noche según tu edad, tipo de piel, problemas y presupuesto, con productos que puedes comprar en España.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-stone-200 bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="font-semibold tracking-tight text-rose-900">
              piel<span className="text-rose-500">·</span>evidencia
            </Link>
            <Link href="/cuestionario" className="text-sm text-stone-600 hover:text-stone-900">
              Hacer el cuestionario
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-stone-200 bg-white text-xs text-stone-500">
          <div className="mx-auto max-w-5xl space-y-1 px-4 py-4">
            <p>
              Esta web ofrece información general y no sustituye la consulta con un dermatólogo o farmacéutico.
            </p>
            <p>
              Fotos e ingredientes de productos:{" "}
              <a className="underline" href="https://world.openbeautyfacts.org" target="_blank" rel="noreferrer">
                Open Beauty Facts
              </a>{" "}
              (imágenes CC BY-SA 3.0, datos ODbL). No tenemos relación comercial con ninguna marca.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
