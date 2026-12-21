import type { Metadata } from "next";
import { obtenerCatalogo } from "@/lib/datos/catalogo-servidor";
import { Rutina } from "./Rutina";

export const metadata: Metadata = {
  title: "Tu rutina de skincare",
};

export default async function PaginaRutina() {
  // El catálogo se lee en el servidor (con caché) y se pasa a la parte del navegador.
  const { productos } = await obtenerCatalogo();
  return <Rutina productos={productos} />;
}
