import type { Regla } from "@skincare/motor";
import { ETIQUETA_EVIDENCIA } from "@/lib/etiquetas";

/** Una regla con su nivel de evidencia, su explicación y sus estudios. */
export function ReglaExplicada({ regla }: { regla: Regla }) {
  return (
    <div>
      <p className="font-medium text-tinta">
        {regla.nombre}{" "}
        <span className="ml-1 rounded-full bg-acento/10 px-2 py-0.5 text-xs font-medium text-acento">
          {ETIQUETA_EVIDENCIA[regla.evidencia]}
        </span>
      </p>
      <p className="mt-1 text-tinta">{regla.justificacion}</p>
      {regla.referencias.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-xs text-tinta-suave">
          {regla.referencias.map((ref) => (
            <li key={ref.pmid}>
              <a
                className="underline hover:text-acento"
                href={ref.doi ? `https://doi.org/${ref.doi}` : `https://pubmed.ncbi.nlm.nih.gov/${ref.pmid}/`}
                target="_blank"
                rel="noreferrer"
              >
                {ref.cita}
              </a>{" "}
              (PMID {ref.pmid})
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
