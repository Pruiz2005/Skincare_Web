import Image from "next/image";
import type { Producto } from "@/lib/dominio/producto";
import type { CategoriaPaso } from "@/lib/dominio/rutina";

const ICONO_CATEGORIA: Record<CategoriaPaso, string> = {
  desmaquillante: "💧",
  limpiador: "🫧",
  serum: "🧪",
  tratamiento: "🩹",
  exfoliante: "✨",
  hidratante: "🧴",
  fotoprotector: "☀️",
};

/** Foto del producto, o un icono genérico de su categoría si no hay foto con licencia. */
export function FotoProducto({ producto, tamano }: { producto: Producto; tamano: number }) {
  if (!producto.imagen) {
    return (
      <div
        className="flex items-center justify-center rounded-lg bg-stone-100"
        style={{ width: tamano, height: tamano, fontSize: tamano / 2.5 }}
        aria-hidden
      >
        {ICONO_CATEGORIA[producto.categoria]}
      </div>
    );
  }
  return (
    <Image
      src={producto.imagen.url}
      alt={`${producto.marca} ${producto.nombre}`}
      width={tamano}
      height={tamano}
      className="rounded-lg bg-white object-contain"
      style={{ width: tamano, height: tamano }}
    />
  );
}
