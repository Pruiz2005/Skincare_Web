import Image from "next/image";
import { ILUSTRACIONES } from "@/data/ilustraciones";
import { RECORTES } from "@/data/recortes";
import type { CategoriaPaso, Producto } from "@skincare/contrato";
import { IlustracionEnvase } from "./IlustracionEnvase";

const ICONO_CATEGORIA: Record<CategoriaPaso, string> = {
  desmaquillante: "💧",
  limpiador: "🫧",
  serum: "🧪",
  tratamiento: "🩹",
  exfoliante: "✨",
  hidratante: "🧴",
  fotoprotector: "☀️",
};

/** Tamaño a partir del cual cabe el texto "Foto no disponible" bajo el icono. */
const TAMANO_CON_TEXTO = 96;

/** Foto del producto; si no hay foto con licencia, un dibujo propio del envase o un icono de su categoría. */
export function FotoProducto({ producto, tamano }: { producto: Producto; tamano: number }) {
  if (!producto.imagen) {
    const ilustracion = ILUSTRACIONES[producto.id];
    const conTexto = !ilustracion && tamano >= TAMANO_CON_TEXTO;
    return (
      <div
        role="img"
        aria-label={ilustracion ? `Ilustración de ${producto.marca} ${producto.nombre}, no es una foto` : "Foto no disponible"}
        title={ilustracion ? undefined : "Foto no disponible"}
        className="flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl bg-[linear-gradient(135deg,rgb(255_126_182/0.18),rgb(167_139_250/0.18),rgb(103_212_255/0.18))] text-center ring-1 ring-white/80"
        style={{ width: tamano, height: tamano }}
      >
        {ilustracion ? (
          <IlustracionEnvase ilustracion={ilustracion} alto={tamano * 0.84} />
        ) : (
          <span aria-hidden style={{ fontSize: conTexto ? tamano / 3.5 : tamano / 2.5 }}>
            {ICONO_CATEGORIA[producto.categoria]}
          </span>
        )}
        {conTexto && (
          <span aria-hidden className="px-1 text-[11px] leading-tight text-tinta-suave">
            Foto no disponible
          </span>
        )}
      </div>
    );
  }
  const recorte = RECORTES[producto.id];
  if (recorte) {
    return (
      <Image
        src={recorte.src}
        alt={`${producto.marca} ${producto.nombre}`}
        width={tamano}
        height={tamano}
        className="rounded-2xl bg-[linear-gradient(145deg,#ffe3ef,#ece4ff_55%,#dcf4ff)] object-contain p-1.5 ring-1 ring-white/80"
        style={{ width: tamano, height: tamano }}
      />
    );
  }
  return (
    <Image
      src={producto.imagen.url}
      alt={`${producto.marca} ${producto.nombre}`}
      width={tamano}
      height={tamano}
      className="rounded-2xl bg-white object-contain p-1 ring-1 ring-white/80"
      style={{ width: tamano, height: tamano }}
    />
  );
}
