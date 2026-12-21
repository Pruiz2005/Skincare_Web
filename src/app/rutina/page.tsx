import type { Metadata } from "next";
import { Rutina } from "./Rutina";

export const metadata: Metadata = {
  title: "Tu rutina de skincare",
};

export default function PaginaRutina() {
  return <Rutina />;
}
