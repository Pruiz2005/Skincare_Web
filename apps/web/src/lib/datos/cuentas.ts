import type { Session } from "@supabase/supabase-js";
import { clienteNavegador } from "@/lib/supabase/cliente-navegador";
import { leerConfigSupabase } from "@/lib/supabase/config";
import { guardarRutina, type RutinaParaGuardar, SESION_CADUCADA } from "./api";

export type { RutinaParaGuardar };

export interface Sesion {
  correo: string | null;
}

/**
 * Cuentas de usuario, sin que la interfaz sepa qué servicio hay detrás. Supabase solo
 * lleva la sesión: la web no lee ni escribe sus tablas.
 */
export interface Cuentas {
  /** Avisa de la sesión actual y de cada cambio. Devuelve cómo dejar de escuchar. */
  observar(alCambiar: (sesion: Sesion | null) => void, alFallarEnlace: () => void): () => void;
  enviarEnlace(correo: string): Promise<void>;
  /** Guarda la rutina, a través de la API y sin datos de salud. */
  guardar(rutina: RutinaParaGuardar): Promise<void>;
  salir(): Promise<void>;
}

/** Lee el error que Supabase deja en la URL cuando un enlace ha caducado o ya se usó. */
function hayErrorEnUrl(url: URL): boolean {
  return url.searchParams.has("error_description") || new URLSearchParams(url.hash.slice(1)).has("error_description");
}

const aSesion = (s: Session | null): Sesion | null => (s ? { correo: s.user.email ?? null } : null);

export function hayCuentasConfiguradas(): boolean {
  return leerConfigSupabase() !== null;
}

/** Null si no hay cuentas configuradas: la app funciona igual, pero sin guardar. */
export function abrirCuentas(): Cuentas | null {
  const cliente = clienteNavegador();
  if (!cliente) return null;
  return {
    observar(alCambiar, alFallarEnlace) {
      let activo = true;
      const url = new URL(window.location.href);
      const venimosDelCorreo = url.searchParams.has("code");
      const errorEnlace = hayErrorEnUrl(url);
      void cliente.auth.getSession().then(({ data }) => {
        if (!activo) return;
        alCambiar(aSesion(data.session));
        if (errorEnlace || (venimosDelCorreo && !data.session)) alFallarEnlace();
      });
      const { data } = cliente.auth.onAuthStateChange((_evento, nueva) => alCambiar(aSesion(nueva)));
      return () => {
        activo = false;
        data.subscription.unsubscribe();
      };
    },
    async enviarEnlace(correo) {
      const { error } = await cliente.auth.signInWithOtp({
        email: correo,
        options: { emailRedirectTo: `${window.location.origin}/rutina` },
      });
      if (error) throw new Error(`No se pudo enviar el correo: ${error.message}`);
    },
    async guardar(rutina) {
      const { data } = await cliente.auth.getSession();
      if (!data.session) throw new Error(SESION_CADUCADA);
      await guardarRutina(data.session.access_token, rutina);
    },
    async salir() {
      await cliente.auth.signOut();
    },
  };
}
