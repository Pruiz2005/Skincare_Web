"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { guardarRutina, type RutinaParaGuardar } from "@/lib/datos/rutinas";
import { clienteNavegador } from "@/lib/supabase/cliente-navegador";

type Estado =
  | { tipo: "inicio" }
  | { tipo: "pidiendo-correo" }
  | { tipo: "enviando" }
  | { tipo: "correo-enviado"; correo: string }
  | { tipo: "guardando" }
  | { tipo: "guardada" }
  | { tipo: "error"; mensaje: string };

/** Lee el error que Supabase deja en la URL cuando un enlace ha caducado o ya se usó. */
function errorEnUrl(): string | null {
  const url = new URL(window.location.href);
  const hash = new URLSearchParams(url.hash.slice(1));
  return url.searchParams.get("error_description") ?? hash.get("error_description");
}

/**
 * Botón "Guardar mi rutina". Para guardar hace falta una cuenta, que se crea
 * o se abre con un enlace mágico por correo (sin contraseña). Sin cuenta, la
 * app funciona igual que antes. Si Supabase no está configurado, no se muestra.
 */
export function GuardarRutina({ rutina }: { rutina: RutinaParaGuardar }) {
  const [cliente] = useState(clienteNavegador);
  const [sesion, setSesion] = useState<Session | null>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: "inicio" });
  const [correo, setCorreo] = useState("");

  useEffect(() => {
    if (!cliente) return;
    let activo = true;
    const venimosDelCorreo = new URL(window.location.href).searchParams.has("code");
    void cliente.auth.getSession().then(({ data }) => {
      if (!activo) return;
      setSesion(data.session);
      const error = errorEnUrl();
      if (error || (venimosDelCorreo && !data.session)) {
        setEstado({
          tipo: "error",
          mensaje:
            "El enlace no ha funcionado. Puede que haya caducado o que lo hayas abierto en otro navegador. Pide uno nuevo desde este navegador.",
        });
      }
    });
    const { data } = cliente.auth.onAuthStateChange((_evento, nueva) => setSesion(nueva));
    return () => {
      activo = false;
      data.subscription.unsubscribe();
    };
  }, [cliente]);

  if (!cliente) return null;

  async function enviarEnlace(e: React.FormEvent) {
    e.preventDefault();
    if (!cliente) return;
    const limpio = correo.trim();
    setEstado({ tipo: "enviando" });
    const { error } = await cliente.auth.signInWithOtp({
      email: limpio,
      options: { emailRedirectTo: `${window.location.origin}/rutina` },
    });
    setEstado(
      error
        ? { tipo: "error", mensaje: `No se pudo enviar el correo: ${error.message}` }
        : { tipo: "correo-enviado", correo: limpio },
    );
  }

  async function guardar() {
    if (!cliente || !sesion) return;
    setEstado({ tipo: "guardando" });
    try {
      await guardarRutina(cliente, sesion.user.id, rutina);
      setEstado({ tipo: "guardada" });
    } catch (e) {
      setEstado({ tipo: "error", mensaje: e instanceof Error ? e.message : "No se pudo guardar la rutina." });
    }
  }

  const boton = "boton-holo rounded-full px-5 py-2 text-sm";

  return (
    <section className="cristal mt-6 animate-aparecer rounded-3xl p-5 [animation-delay:160ms] sm:p-6" aria-labelledby="titulo-guardar">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="titulo-guardar" className="font-display font-semibold">
            💾 Guarda tu rutina
          </h2>
          <p className="text-sm text-tinta-suave">
            {sesion
              ? `Has entrado como ${sesion.user.email ?? "usuario"}.`
              : "Para guardarla necesitas una cuenta. Te enviamos un enlace al correo, sin contraseña."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {sesion ? (
            <>
              <button type="button" className={boton} onClick={guardar} disabled={estado.tipo === "guardando"}>
                {estado.tipo === "guardando" ? "Guardando…" : "Guardar mi rutina"}
              </button>
              <button
                type="button"
                className="text-sm text-tinta-suave underline hover:text-acento"
                onClick={() => {
                  void cliente.auth.signOut();
                  setEstado({ tipo: "inicio" });
                }}
              >
                Cerrar sesión
              </button>
            </>
          ) : (
            estado.tipo !== "pidiendo-correo" &&
            estado.tipo !== "enviando" && (
              <button type="button" className={boton} onClick={() => setEstado({ tipo: "pidiendo-correo" })}>
                Guardar mi rutina
              </button>
            )
          )}
        </div>
      </div>

      {!sesion && (estado.tipo === "pidiendo-correo" || estado.tipo === "enviando") && (
        <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={enviarEnlace}>
          <label htmlFor="correo" className="sr-only">
            Tu correo electrónico
          </label>
          <input
            id="correo"
            type="email"
            required
            autoComplete="email"
            placeholder="tu@correo.com"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            className="min-w-0 flex-1 rounded-full border border-white/80 bg-white/70 px-4 py-2 text-sm focus-visible:ring-2 focus-visible:ring-acento focus-visible:outline-none"
          />
          <button type="submit" className={boton} disabled={estado.tipo === "enviando"}>
            {estado.tipo === "enviando" ? "Enviando…" : "Enviarme el enlace"}
          </button>
        </form>
      )}

      <p role="status" className="mt-2 text-sm">
        {estado.tipo === "correo-enviado" && (
          <span className="text-emerald-700">
            Te hemos enviado un enlace a {estado.correo}. Ábrelo en este mismo navegador para entrar y luego pulsa «Guardar
            mi rutina».
          </span>
        )}
        {estado.tipo === "guardada" && <span className="text-emerald-700">Rutina guardada en tu cuenta.</span>}
        {estado.tipo === "error" && <span className="text-amber-700">{estado.mensaje}</span>}
      </p>
    </section>
  );
}
