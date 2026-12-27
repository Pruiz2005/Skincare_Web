import type { Metadata } from "next";
import { hayCuentasConfiguradas } from "@/lib/datos/cuentas";

export const metadata: Metadata = {
  title: "Privacidad",
};

const REPOSITORIO = "https://github.com/Pruiz2005/Skincare_Web";

function Apartado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="cristal space-y-3 rounded-3xl p-6">
      <h2 className="font-display text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

export default function PaginaPrivacidad() {
  const hayCuentas = hayCuentasConfiguradas();
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Privacidad</h1>
      <p className="text-tinta-suave">Qué pasa con tus datos cuando usas esta web, explicado sin letra pequeña.</p>

      <Apartado titulo="Tus respuestas se quedan en tu navegador">
        <p>
          Lo que contestas en el test se guarda en este dispositivo, en el almacenamiento del navegador, para poder
          enseñarte tu rutina. Los datos de salud (embarazo, lactancia y medicación) nunca se envían a ningún servidor.
        </p>
        <p>
          Para borrarlo todo, elimina los datos de esta web desde los ajustes de tu navegador. Si compartes el
          dispositivo, quien lo use después podría ver tus respuestas.
        </p>
      </Apartado>

      <Apartado titulo="Si compartes tu rutina">
        <p>
          El mensaje se crea en tu dispositivo y lo envías tú desde WhatsApp, tu correo u otra app, que tienen sus propias
          normas de privacidad. Lleva los pasos y los productos, sin tus respuestas ni tus datos de salud. Ten en cuenta
          que los productos pueden dar pistas sobre tu piel.
        </p>
        <p>
          El mensaje incluye un enlace que lleva dentro la lista de productos, y cualquiera que lo tenga puede verla. No
          la guardamos, pero al abrirlo (o al crear la app de mensajes la tarjeta con el neceser) nuestro alojamiento
          recibe esa dirección, como la de cualquier página.
        </p>
      </Apartado>

      <Apartado titulo="El asistente">
        <p>
          No es una inteligencia artificial: tu navegador busca la respuesta entre textos ya preparados y nuestro
          catálogo. Lo que escribes no se envía a ningún servidor ni se guarda, y se borra al salir de la página. Para
          responderte tiene en cuenta lo que contestaste en el test.
        </p>
        <p>«Buscar tiendas» abre Google con el nombre del producto, y nada más. Google aplica sus propias normas de privacidad.</p>
      </Apartado>

      <Apartado titulo="Cuentas">
        {hayCuentas ? (
          <p>
            Puedes usar la web sin cuenta. Si creas una, tu correo se guarda en Supabase, el servicio que usamos para las
            cuentas. Cuando guardas tu rutina, tu navegador la envía a nuestro servidor con tus respuestas, menos los datos
            de salud, y el servidor la guarda en tu cuenta de Supabase.
          </p>
        ) : (
          <p>En esta versión no hay cuentas: no te pedimos el nombre ni el correo.</p>
        )}
      </Apartado>

      <Apartado titulo="Sin publicidad ni seguimiento">
        <p>No usamos cookies de publicidad ni herramientas de analítica, y no vendemos ni cedemos datos a nadie.</p>
      </Apartado>

      <Apartado titulo="Lo que recibe el alojamiento">
        <p>
          Como en cualquier web, la empresa que la aloja recibe datos técnicos de cada visita, como la dirección IP, el
          tipo de navegador y la página que abres. Los usa para que la web funcione y para protegerla. Los enlaces a
          otras webs, como PubMed, tienen sus propias normas de privacidad.
        </p>
      </Apartado>

      <Apartado titulo="Dudas">
        <p>
          Puedes escribirnos en la{" "}
          <a className="underline hover:text-acento" href={`${REPOSITORIO}/issues`} target="_blank" rel="noreferrer">
            página del proyecto en GitHub
          </a>
          . Es pública: no incluyas datos personales ni de salud.
        </p>
      </Apartado>

      <p className="text-sm text-tinta-suave">Última actualización: 27 de diciembre de 2026.</p>
    </div>
  );
}
