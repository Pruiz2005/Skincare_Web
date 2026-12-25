import { OPINIONES } from "@/data/opiniones";
import { INFO_INGREDIENTES } from "@/lib/dominio/ingredientes";
import type { TipoPiel } from "@/lib/dominio/perfil";
import type { Producto } from "@/lib/dominio/producto";
import { elegirOpinion, ingredienteEnFrase } from "@/lib/motor/elegir-opinion";

/**
 * Una opinión real de alguien que dice haber usado el producto u otro con el
 * mismo ingrediente (y entonces dice cuál, antes de la cita). Va aparte de los
 * estudios y aclara que no es evidencia científica.
 */
export function OpinionesClientes({ producto, tipoPiel }: { producto: Producto; tipoPiel: TipoPiel }) {
  const opinion = elegirOpinion(OPINIONES.productos[producto.id], tipoPiel);
  if (!opinion) return null;

  const { fuente } = OPINIONES;
  const { sobre } = opinion;
  return (
    <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-3">
      <p className="font-medium text-tinta">
        <span aria-hidden>💬 </span>
        {sobre
          ? `Opinión sobre otro producto con ${ingredienteEnFrase(INFO_INGREDIENTES[sobre.ingrediente].nombre)}`
          : "La opinión de alguien que lo ha usado"}
      </p>
      {sobre && (
        <p className="text-xs text-tinta-suave">
          Habla de <span className="font-medium text-tinta">{sobre.nombre}</span>, no del que te recomendamos.
        </p>
      )}
      <figure className="mt-2">
        <blockquote className="border-l-2 border-amber-300 pl-3 text-tinta italic">«{opinion.texto}»</blockquote>
        <figcaption className="mt-1 pl-3 text-xs text-tinta-suave">
          {opinion.tipoPiel && <>Persona con piel {opinion.tipoPiel} · </>}
          {opinion.anio} · fragmento traducido del inglés
        </figcaption>
      </figure>
      <p className="mt-2 text-xs text-tinta-suave">
        Es la experiencia de una persona, no evidencia científica, y no cambia lo que te recomendamos. No podemos
        comprobar que usara el producto. Reseña de {fuente.tienda}:{" "}
        <a className="underline hover:text-acento" href={fuente.url} target="_blank" rel="noreferrer">
          {fuente.nombre}
        </a>
        , {fuente.autoria}, licencia {fuente.licencia}.
      </p>
    </div>
  );
}
