"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Opcion } from "@/components/Opcion";
import {
  ETIQUETA_EDAD,
  ETIQUETA_OBJETIVO,
  ETIQUETA_PROBLEMA,
  INFO_EXPERIENCIA,
  INFO_TIPO_PIEL,
} from "@/lib/dominio/etiquetas";
import {
  EXPERIENCIAS_ACTIVOS,
  OBJETIVOS,
  PROBLEMAS,
  RANGOS_EDAD,
  TIPOS_PIEL,
  type ExperienciaActivos,
  type Objetivo,
  type Perfil,
  type Problema,
  type RangoEdad,
  type TipoPiel,
} from "@/lib/dominio/perfil";
import { guardarPerfil } from "@/lib/perfil-guardado";
import { OPCIONES_PRESUPUESTO } from "@/lib/presupuestos";

interface Borrador {
  edad?: RangoEdad;
  tipoPiel?: TipoPiel;
  problemas: Problema[];
  objetivos: Objetivo[];
  embarazoOLactancia?: boolean;
  isotretinoinaOral?: boolean;
  usaMaquillaje?: boolean;
  experienciaActivos?: ExperienciaActivos;
  /** undefined = aún sin elegir; null = sin límite. */
  presupuestoMaximo?: number | null;
}

function aPerfil(b: Borrador): Perfil | null {
  if (
    !b.edad ||
    !b.tipoPiel ||
    b.embarazoOLactancia === undefined ||
    b.isotretinoinaOral === undefined ||
    b.usaMaquillaje === undefined ||
    !b.experienciaActivos ||
    b.presupuestoMaximo === undefined
  ) {
    return null;
  }
  return {
    edad: b.edad,
    tipoPiel: b.tipoPiel,
    problemas: b.problemas,
    objetivos: b.objetivos,
    embarazoOLactancia: b.embarazoOLactancia,
    isotretinoinaOral: b.isotretinoinaOral,
    usaMaquillaje: b.usaMaquillaje,
    experienciaActivos: b.experienciaActivos,
    presupuestoMaximo: b.presupuestoMaximo,
  };
}

function alternar<T>(lista: readonly T[], valor: T): T[] {
  return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor];
}

function SiNo({ valor, onChange }: { valor: boolean | undefined; onChange: (v: boolean) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Opcion titulo="Sí" seleccionada={valor === true} onClick={() => onChange(true)} />
      <Opcion titulo="No" seleccionada={valor === false} onClick={() => onChange(false)} />
    </div>
  );
}

function Pregunta({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-lg font-semibold text-stone-900">{titulo}</legend>
      {ayuda && <p className="-mt-1 text-sm text-stone-500">{ayuda}</p>}
      {children}
    </fieldset>
  );
}

export function Cuestionario() {
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [b, setB] = useState<Borrador>({ problemas: [], objetivos: [] });
  const [presupuestoLibre, setPresupuestoLibre] = useState("");

  const actualizar = (cambios: Partial<Borrador>) => setB((prev) => ({ ...prev, ...cambios }));

  const pasos: { titulo: string; completo: boolean; contenido: React.ReactNode }[] = [
    {
      titulo: "Tu edad",
      completo: b.edad !== undefined,
      contenido: (
        <Pregunta titulo="¿Cuántos años tienes?" ayuda="Las necesidades de la piel cambian por etapas.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {RANGOS_EDAD.map((e) => (
              <Opcion key={e} titulo={ETIQUETA_EDAD[e]} seleccionada={b.edad === e} onClick={() => actualizar({ edad: e })} />
            ))}
          </div>
        </Pregunta>
      ),
    },
    {
      titulo: "Tu tipo de piel",
      completo: b.tipoPiel !== undefined,
      contenido: (
        <Pregunta
          titulo="¿Cómo es tu piel?"
          ayuda="Truco: lávate la cara, no te pongas nada y fíjate en cómo está al cabo de una hora."
        >
          <div className="space-y-3">
            {TIPOS_PIEL.map((t) => (
              <Opcion
                key={t}
                titulo={INFO_TIPO_PIEL[t].nombre}
                pista={INFO_TIPO_PIEL[t].pista}
                seleccionada={b.tipoPiel === t}
                onClick={() => actualizar({ tipoPiel: t })}
              />
            ))}
          </div>
        </Pregunta>
      ),
    },
    {
      titulo: "Lo que te preocupa",
      completo: true,
      contenido: (
        <Pregunta titulo="¿Qué te gustaría mejorar?" ayuda="Elige todas las que quieras, o ninguna.">
          <div className="grid gap-3 sm:grid-cols-2">
            {PROBLEMAS.map((p) => (
              <Opcion
                key={p}
                modo="checkbox"
                titulo={ETIQUETA_PROBLEMA[p]}
                seleccionada={b.problemas.includes(p)}
                onClick={() => actualizar({ problemas: alternar(b.problemas, p) })}
              />
            ))}
          </div>
        </Pregunta>
      ),
    },
    {
      titulo: "Tus objetivos",
      completo: true,
      contenido: (
        <Pregunta titulo="¿Y qué buscas en tu rutina?" ayuda="Opcional: elige las que quieras.">
          <div className="grid gap-3 sm:grid-cols-2">
            {OBJETIVOS.map((o) => (
              <Opcion
                key={o}
                modo="checkbox"
                titulo={ETIQUETA_OBJETIVO[o]}
                seleccionada={b.objetivos.includes(o)}
                onClick={() => actualizar({ objetivos: alternar(b.objetivos, o) })}
              />
            ))}
          </div>
        </Pregunta>
      ),
    },
    {
      titulo: "Tu situación",
      completo:
        b.embarazoOLactancia !== undefined &&
        b.isotretinoinaOral !== undefined &&
        b.usaMaquillaje !== undefined &&
        b.experienciaActivos !== undefined,
      contenido: (
        <div className="space-y-8">
          <Pregunta titulo="¿Estás embarazada o en periodo de lactancia?" ayuda="Algunos ingredientes se evitan por precaución.">
            <SiNo valor={b.embarazoOLactancia} onChange={(v) => actualizar({ embarazoOLactancia: v })} />
          </Pregunta>
          <Pregunta titulo="¿Tomas isotretinoína oral ahora mismo?" ayuda="Pastillas para el acné con receta (por ejemplo, Roacután).">
            <SiNo valor={b.isotretinoinaOral} onChange={(v) => actualizar({ isotretinoinaOral: v })} />
          </Pregunta>
          <Pregunta titulo="¿Usas maquillaje a diario?">
            <SiNo valor={b.usaMaquillaje} onChange={(v) => actualizar({ usaMaquillaje: v })} />
          </Pregunta>
          <Pregunta titulo="¿Has usado antes retinol, ácidos o vitamina C?">
            <div className="space-y-3">
              {EXPERIENCIAS_ACTIVOS.map((e) => (
                <Opcion
                  key={e}
                  titulo={INFO_EXPERIENCIA[e].nombre}
                  pista={INFO_EXPERIENCIA[e].pista}
                  seleccionada={b.experienciaActivos === e}
                  onClick={() => actualizar({ experienciaActivos: e })}
                />
              ))}
            </div>
          </Pregunta>
        </div>
      ),
    },
    {
      titulo: "Tu presupuesto",
      completo: b.presupuestoMaximo !== undefined,
      contenido: (
        <Pregunta
          titulo="¿Cuánto quieres gastar en total?"
          ayuda="Es lo que costaría comprar todos los productos de la rutina. Lo podrás cambiar después."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {OPCIONES_PRESUPUESTO.map((o) => (
              <Opcion
                key={o.etiqueta}
                titulo={o.etiqueta}
                pista={o.pista}
                seleccionada={presupuestoLibre === "" && b.presupuestoMaximo === o.valor}
                onClick={() => {
                  setPresupuestoLibre("");
                  actualizar({ presupuestoMaximo: o.valor });
                }}
              />
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2 text-sm text-stone-600">
            Otra cantidad:
            <input
              type="number"
              min={1}
              inputMode="numeric"
              value={presupuestoLibre}
              onChange={(e) => {
                setPresupuestoLibre(e.target.value);
                const n = Number(e.target.value);
                actualizar({ presupuestoMaximo: e.target.value !== "" && n > 0 ? n : undefined });
              }}
              className="w-24 rounded-lg border border-stone-300 px-3 py-1.5"
              placeholder="€"
            />
            €
          </label>
        </Pregunta>
      ),
    },
  ];

  const actual = pasos[paso];
  if (!actual) return null;
  const ultimo = paso === pasos.length - 1;

  const siguiente = () => {
    if (!ultimo) {
      setPaso(paso + 1);
      return;
    }
    const perfil = aPerfil(b);
    if (!perfil) return;
    guardarPerfil(perfil);
    router.push("/rutina");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-8">
        <div className="flex justify-between text-sm text-stone-500">
          <span>{actual.titulo}</span>
          <span>
            {paso + 1} de {pasos.length}
          </span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-stone-200" role="progressbar" aria-valuenow={paso + 1} aria-valuemin={1} aria-valuemax={pasos.length}>
          <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${((paso + 1) / pasos.length) * 100}%` }} />
        </div>
      </div>

      {actual.contenido}

      <div className="mt-10 flex justify-between">
        <button
          type="button"
          onClick={() => setPaso(paso - 1)}
          disabled={paso === 0}
          className="rounded-full px-5 py-2.5 text-stone-600 hover:text-stone-900 disabled:invisible"
        >
          ← Atrás
        </button>
        <button
          type="button"
          onClick={siguiente}
          disabled={!actual.completo}
          className="rounded-full bg-rose-600 px-6 py-2.5 font-medium text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-stone-300"
        >
          {ultimo ? "Ver mi rutina" : "Siguiente →"}
        </button>
      </div>
    </div>
  );
}
