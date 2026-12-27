# Skincare App

Recomienda una rutina de skincare de mañana y noche según la edad, el tipo de piel, los problemas, los objetivos y el presupuesto. Cada recomendación viene de una regla con su justificación y referencias de PubMed. Los productos se pueden comprar en España y se muestran con foto.

## Desarrollo

```bash
npm install
npm run dev        # API en http://localhost:4000 y web en http://localhost:3000
npm test           # todos los tests
npm run typecheck
npm run lint
```

## Supabase (Fase 2)

La app usa el plan **gratuito** de Supabase para el catálogo y las cuentas. Si Supabase no está configurado o no responde, la app sigue funcionando con el catálogo del archivo y sin cuentas.

1. Copia `.env.example` como `.env.local` en `apps/web` y en `apps/api`, y pon en los dos la URL del proyecto y la clave **publicable** (nunca la secret ni la service_role). La API lee el catálogo y guarda las rutinas; la web solo inicia sesión.
2. En el panel de Supabase, **SQL Editor → New query**, pega y ejecuta en este orden:
   1. `supabase/migrations/20261221120000_productos_y_precios.sql`
   2. `supabase/migrations/20261221130000_perfiles_y_rutinas.sql`
   3. `supabase/migrations/20261221140000_sin_datos_de_salud.sql` (impide guardar embarazo e isotretinoína en el servidor)
   4. `supabase/migrations/20261221150000_codigo_barras_opcional.sql` (permite productos sin código de barras)
   5. `supabase/semilla/productos.sql` (carga los productos)
3. En **Authentication → URL Configuration**: *Site URL* `http://localhost:3000` y, en *Redirect URLs*, `http://localhost:3000/rutina`.

Si cambias el catálogo, vuelve a generarlo con
`node scripts/catalogo/generar-catalogo.mjs apps/api/src/datos/productos.ts supabase/semilla/productos.sql`
y ejecuta otra vez `supabase/semilla/productos.sql` en el SQL Editor. La app relee el catálogo como mucho cada hora.

## Publicación (versión de prueba)

La versión de prueba está en https://skincare-web-wine.vercel.app (Vercel, plan gratuito). Cada cambio que llega a `main` se publica solo.

- **Sin cuentas:** no se añaden en Vercel las variables de Supabase. La API usa el catálogo del archivo y la web oculta «Guarda tu rutina».
- **Probarla igual en el ordenador:** con la API en marcha (`npm run dev:api`), compila con las dos variables `NEXT_PUBLIC_SUPABASE_…` vacías (`npm run build:web`) y arranca con `npm start -w @skincare/web`.
- **Aviso y buscadores:** `VERSION_PRUEBA`, en `apps/web/src/lib/version-prueba.ts`, muestra el aviso y pide a los buscadores que no incluyan la web. Ningún profesional sanitario va a revisar las recomendaciones: si algún día se pone en `false`, la web tiene que seguir diciéndolo.
- **Volver a una versión anterior o retirarla:** en el panel de Vercel, desde *Deployments* o borrando el proyecto en *Settings*.

### Publicar la web y la API por separado

Hacen falta dos proyectos de Vercel conectados a este repositorio. Hazlo en este orden:

1. **Proyecto nuevo para la API:** *Root Directory* `apps/api` y variable `ORIGENES_WEB` con la dirección de la web (`https://skincare-web-wine.vercel.app`). Comprueba que `/v1/resumen` responde.
2. **Proyecto actual de la web:** cambia *Root Directory* a `apps/web` y añade `NEXT_PUBLIC_API_URL` con la dirección de la API.
3. Lleva los cambios a `main`. Publica siempre primero la API si cambia el contrato.

## Estructura

- `apps/web/`: la web (Next.js): portada, cuestionario (`/cuestionario`), resultado (`/rutina`), asistente (`/asistente`) y cliente de la API (`src/lib/datos/`).
- `apps/api/`: la API (Hono): catálogo, evidencia, opiniones y guardado de rutinas. En `src/datos/` están los archivos generados (`productos.ts` es el respaldo si Supabase no responde).
- `packages/contrato/`: tipos y validación de lo que se intercambian la web y la API.
- `packages/motor/`: reglas, referencias y selección de productos con presupuesto. Se ejecuta en el navegador.
- `tests/`: tests que cruzan varias partes.
- `supabase/`: migraciones SQL (tablas y seguridad por filas) y SQL de carga del catálogo.
- `docs/decisiones.md`: decisiones importantes y tareas pendientes.

Fotos e ingredientes de productos: [Open Beauty Facts](https://world.openbeautyfacts.org) (imágenes CC BY-SA 3.0, datos ODbL).

Esta aplicación ofrece información general y no sustituye la consulta con un dermatólogo.

## Evidencia científica (Fase 3)

Los estudios que respaldan las reglas salen de PubMed mediante los scripts de Python de `pipeline/`, que buscan, clasifican y proponen artículos para revisión humana. Solo los aceptados llegan a la app (`apps/api/src/datos/evidencia.ts`). Instrucciones en [pipeline/README.md](pipeline/README.md).
