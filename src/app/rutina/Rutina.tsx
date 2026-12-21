"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { GuardarRutina } from "@/components/rutina/GuardarRutina";
import { PasoCard } from "@/components/rutina/PasoCard";
import { ETIQUETA_MOMENTO, formatearEuros } from "@/lib/dominio/etiquetas";
import type { Perfil } from "@/lib/dominio/perfil";
import type { Producto } from "@/lib/dominio/producto";
import type { Regla } from "@/lib/dominio/regla";
import { pasosDelMomento, type Momento, type OpcionProducto, type PasoConProductos } from "@/lib/dominio/rutina";
import { generarRutina } from "@/lib/motor/generar-rutina";
import { redondear } from "@/lib/motor/seleccionar-productos";
import { REGLAS } from "@/lib/motor/reglas";
import { guardarPerfil, leerPerfilGuardado, perfilDesdeTexto, suscribirPerfil } from "@/lib/perfil-guardado";
import { OPCIONES_PRESUPUESTO } from "@/lib/presupuestos";

const REGLAS_POR_ID: ReadonlyMap<string, Regla> = new Map(REGLAS.map((r) => [r.id, r]));
const MOMENTOS: readonly Momento[] = ["manana", "noche"];

function elegidoPara(item: PasoConProductos, elecciones: Readonly<Record<string, string>>): OpcionProducto | null {
  const id = elecciones[item.paso.id];
  if (!id) return item.recomendado;
  return [item.recomendado, ...item.alternativas].find((o) => o?.producto.id === id) ?? item.recomendado;
}

export function Rutina({ productos }: { productos: readonly Producto[] }) {
  const texto = useSyncExternalStore(suscribirPerfil, leerPerfilGuardado, () => null);
  const perfil = useMemo(() => perfilDesdeTexto(texto), [texto]);

  if (!perfil) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold">Aún no tenemos tu perfil</h1>
        <p className="mt-2 text-stone-600">Responde el cuestionario para ver tu rutina.</p>
        <Link href="/cuestionario" className="mt-6 inline-block rounded-full bg-rose-600 px-6 py-3 font-medium text-white">
          Empezar el cuestionario
        </Link>
      </div>
    );
  }
  // La key reinicia las elecciones de producto cuando cambia el presupuesto.
  return <RutinaParaPerfil key={String(perfil.presupuestoMaximo)} perfil={perfil} productos={productos} />;
}

function RutinaParaPerfil({ perfil, productos }: { perfil: Perfil; productos: readonly Producto[] }) {
  const rutina = useMemo(() => generarRutina(perfil, productos), [perfil, productos]);
  const [elecciones, setElecciones] = useState<Record<string, string>>({});
  const [presupuestoLibre, setPresupuestoLibre] = useState("");

  const cambiarPresupuesto = (presupuestoMaximo: number | null) => guardarPerfil({ ...perfil, presupuestoMaximo });

  // Coste real con los productos que ha elegido el usuario (cada producto cuenta una vez).
  const elegidos = rutina.pasos.map((item) => elegidoPara(item, elecciones)).filter((o) => o !== null);
  const total = redondear(
    [...new Map(elegidos.map((o) => [o.producto.id, o.producto.precio.euros])).values()].reduce((s, x) => s + x, 0),
  );
  const presupuesto = rutina.coste.presupuesto;
  const pasado = presupuesto !== null && total > presupuesto;

  const avisos = [...rutina.avisos].sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === "importante" ? -1 : 1));

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Tu rutina</h1>
          <p className="mt-1 text-stone-600">Basada en tus respuestas. Toca «¿Por qué?» en cada paso para ver la explicación.</p>
        </div>
        <Link href="/cuestionario" className="text-sm text-rose-700 underline">
          Cambiar mis respuestas
        </Link>
      </div>

      {/* Filtro de presupuesto */}
      <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5" aria-labelledby="titulo-presupuesto">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="titulo-presupuesto" className="font-semibold">
            ¿Cuánto quieres gastar?
          </h2>
          <p className={`text-sm ${pasado ? "font-medium text-amber-700" : "text-stone-600"}`}>
            Total de la rutina: <span className="text-lg font-semibold text-stone-900">≈ {formatearEuros(total)}</span>
            {presupuesto !== null && <> de {formatearEuros(presupuesto)}</>}
          </p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {OPCIONES_PRESUPUESTO.map((o) => {
            const activo = presupuesto === o.valor && presupuestoLibre === "";
            return (
              <button
                key={o.etiqueta}
                type="button"
                aria-pressed={activo}
                onClick={() => {
                  setPresupuestoLibre("");
                  cambiarPresupuesto(o.valor);
                }}
                className={`rounded-full border px-4 py-1.5 text-sm ${
                  activo ? "border-rose-600 bg-rose-600 text-white" : "border-stone-300 bg-white hover:border-stone-400"
                }`}
              >
                {o.etiqueta}
              </button>
            );
          })}
          <form
            className="flex items-center gap-1 text-sm"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(presupuestoLibre);
              if (n > 0) cambiarPresupuesto(n);
            }}
          >
            <input
              type="number"
              min={1}
              inputMode="numeric"
              placeholder="Otra"
              value={presupuestoLibre}
              onChange={(e) => setPresupuestoLibre(e.target.value)}
              className="w-20 rounded-full border border-stone-300 px-3 py-1.5"
              aria-label="Otra cantidad en euros"
            />
            <button type="submit" className="rounded-full border border-stone-300 px-3 py-1.5 hover:border-stone-400">
              Aplicar
            </button>
          </form>
        </div>
        {pasado && (
          <p className="mt-2 text-sm text-amber-700">
            Con los productos que has elegido te pasas del presupuesto. Prueba con otras opciones.
          </p>
        )}
        <p className="mt-2 text-xs text-stone-500">
          Es lo que cuesta comprar una vez todos los productos; la mayoría duran entre 1 y 3 meses. Precios orientativos.
        </p>
      </section>

      <GuardarRutina
        rutina={{
          perfil,
          pasos: rutina.pasos.map((item) => ({
            paso: item.paso.id,
            productoId: elegidoPara(item, elecciones)?.producto.id ?? null,
          })),
          totalEuros: total,
        }}
      />

      {/* Avisos */}
      {avisos.length > 0 && (
        <ul className="mt-6 space-y-2">
          {avisos.map((a, i) => (
            <li
              key={i}
              className={`rounded-xl p-3 text-sm ${
                a.nivel === "importante" ? "border border-amber-300 bg-amber-50 text-amber-900" : "bg-sky-50 text-sky-900"
              }`}
            >
              {a.mensaje}
            </li>
          ))}
        </ul>
      )}

      {/* Mañana y noche */}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        {MOMENTOS.map((momento) => (
          <section key={momento} aria-labelledby={`titulo-${momento}`}>
            <h2 id={`titulo-${momento}`} className="mb-3 text-xl font-semibold">
              {momento === "manana" ? "☀️" : "🌙"} {ETIQUETA_MOMENTO[momento]}
            </h2>
            <ol className="space-y-4">
              {pasosDelMomento(rutina, momento).map((item, i) => (
                <PasoCard
                  key={item.paso.id}
                  numero={i + 1}
                  item={item}
                  elegido={elegidoPara(item, elecciones)}
                  onElegir={(productoId) => setElecciones((prev) => ({ ...prev, [item.paso.id]: productoId }))}
                  reglas={REGLAS_POR_ID}
                  repetido={momento === "noche" && item.paso.momentos.includes("manana")}
                />
              ))}
            </ol>
          </section>
        ))}
      </div>

      {/* Para más adelante */}
      {rutina.pospuestos.length > 0 && (
        <section className="mt-10 rounded-2xl border border-dashed border-stone-300 p-5">
          <h2 className="font-semibold">Para más adelante</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {rutina.pospuestos.map(({ paso, motivo }) => (
              <li key={paso.id}>
                <span className="font-medium">{paso.titulo}</span>{" "}
                <span className="text-stone-500">
                  —{" "}
                  {motivo === "presupuesto"
                    ? "no cabe en tu presupuesto actual; súbelo para verlo."
                    : "añádelo cuando tu piel se haya acostumbrado a lo anterior (2-4 semanas)."}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
