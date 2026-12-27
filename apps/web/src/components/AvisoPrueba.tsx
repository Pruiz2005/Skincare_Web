import { VERSION_PRUEBA } from "@/lib/version-prueba";

/** Franja de aviso en todas las páginas mientras la web está en pruebas. */
export function AvisoPrueba() {
  if (!VERSION_PRUEBA) return null;
  return (
    <aside aria-label="Aviso de versión en pruebas" className="bg-tinta px-4 py-2 text-center text-sm text-white">
      <strong className="font-semibold">Versión en pruebas.</strong> Las recomendaciones se basan en estudios
      publicados y no las ha revisado un profesional sanitario.
    </aside>
  );
}
