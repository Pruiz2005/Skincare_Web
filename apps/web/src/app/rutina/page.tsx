import type { Metadata } from "next";
import { obtenerCatalogo, obtenerEvidencia, obtenerOpiniones } from "@/lib/datos/servidor";
import { Rutina } from "./Rutina";

export const metadata: Metadata = {
  title: "Tu rutina de skincare",
};

export default async function PaginaRutina() {
  // Los datos se leen en el servidor (con caché) y se pasan a la parte del navegador.
  const [{ productos }, evidencia, opiniones] = await Promise.all([obtenerCatalogo(), obtenerEvidencia(), obtenerOpiniones()]);
  return <Rutina datos={{ productos, evidencia, opiniones }} />;
}
