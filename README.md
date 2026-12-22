# Skincare App

Recomienda una rutina de skincare de mañana y noche según la edad, el tipo de piel, los problemas, los objetivos y el presupuesto. Cada recomendación viene de una regla con su justificación y referencias de PubMed. Los productos se pueden comprar en España y se muestran con foto.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # tests del motor de reglas y del catálogo
npm run typecheck
npm run lint
```

## Supabase (Fase 2)

La app usa el plan **gratuito** de Supabase para el catálogo y las cuentas. Si Supabase no está configurado o no responde, la app sigue funcionando con el catálogo del archivo y sin cuentas.

1. Copia `.env.example` como `.env.local` y pon la URL del proyecto y la clave **publicable** (nunca la secret ni la service_role).
2. En el panel de Supabase, **SQL Editor → New query**, pega y ejecuta en este orden:
   1. `supabase/migrations/20261221120000_productos_y_precios.sql`
   2. `supabase/migrations/20261221130000_perfiles_y_rutinas.sql`
   3. `supabase/migrations/20261221140000_sin_datos_de_salud.sql` (impide guardar embarazo e isotretinoína en el servidor)
   4. `supabase/migrations/20261221150000_codigo_barras_opcional.sql` (permite productos sin código de barras)
   5. `supabase/semilla/productos.sql` (carga los productos)
3. En **Authentication → URL Configuration**: *Site URL* `http://localhost:3000` y, en *Redirect URLs*, `http://localhost:3000/rutina`.

Si cambias el catálogo, vuelve a generarlo con
`node scripts/catalogo/generar-catalogo.mjs src/data/productos.ts supabase/semilla/productos.sql`
y ejecuta otra vez `supabase/semilla/productos.sql` en el SQL Editor. La app relee el catálogo como mucho cada hora.

## Publicación (versión de prueba)

La versión de prueba está en https://skincare-web-wine.vercel.app (Vercel, plan gratuito). Cada cambio que llega a `main` se publica solo.

- **Sin cuentas:** no se añaden en Vercel las variables de Supabase. La app usa el catálogo del archivo y oculta «Guarda tu rutina».
- **Probarla igual en el ordenador:** compila con las dos variables `NEXT_PUBLIC_SUPABASE_…` vacías (`npm run build` y `npm start`).
- **Aviso y buscadores:** `VERSION_PRUEBA`, en `src/lib/version-prueba.ts`, muestra el aviso y pide a los buscadores que no incluyan la web. No ponerla en `false` hasta que un profesional sanitario revise las recomendaciones.
- **Volver a una versión anterior o retirarla:** en el panel de Vercel, desde *Deployments* o borrando el proyecto en *Settings*.

## Estructura

- `src/lib/dominio/`: tipos del dominio (perfil, ingredientes, producto, rutina, regla) y textos de la interfaz.
- `src/lib/motor/`: reglas, referencias, aplicación de reglas y selección de productos con presupuesto.
- `src/data/productos.ts`: catálogo generado con `scripts/catalogo/generar-catalogo.mjs` (respaldo si Supabase no responde).
- `src/lib/datos/`: lectura y validación del catálogo de Supabase (con caché en el servidor) y guardado de rutinas.
- `src/lib/supabase/`: configuración y cliente de Supabase para el navegador.
- `supabase/`: migraciones SQL (tablas y seguridad por filas) y SQL de carga del catálogo.
- `src/app/`: portada, cuestionario (`/cuestionario`) y resultado (`/rutina`).
- `docs/decisiones.md`: decisiones importantes y tareas pendientes.

Fotos e ingredientes de productos: [Open Beauty Facts](https://world.openbeautyfacts.org) (imágenes CC BY-SA 3.0, datos ODbL).

Esta aplicación ofrece información general y no sustituye la consulta con un dermatólogo.

## Evidencia científica (Fase 3)

Los estudios que respaldan las reglas salen de PubMed mediante los scripts de Python de `pipeline/`, que buscan, clasifican y proponen artículos para revisión humana. Solo los aceptados llegan a la app (`src/data/evidencia.ts`). Instrucciones en [pipeline/README.md](pipeline/README.md).
