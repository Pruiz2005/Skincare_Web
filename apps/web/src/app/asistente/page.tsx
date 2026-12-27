import type { Metadata } from "next";
import { obtenerCatalogo } from "@/lib/datos/servidor";
import { Asistente } from "./Asistente";

export const metadata: Metadata = {
  title: "Asistente de skincare",
};

export default async function PaginaAsistente() {
  const { productos } = await obtenerCatalogo();
  return <Asistente productos={productos} />;
}
