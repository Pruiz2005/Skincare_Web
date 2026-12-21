import type { Metadata } from "next";
import { Cuestionario } from "./Cuestionario";

export const metadata: Metadata = {
  title: "Cuestionario de piel",
};

export default function PaginaCuestionario() {
  return <Cuestionario />;
}
