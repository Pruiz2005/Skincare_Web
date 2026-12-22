# Skincare App

Aplicación web que recomienda rutinas de skincare (mañana y noche) según la edad, el tipo de piel, los problemas y los objetivos del usuario, basándose en evidencia científica.

## Fases

- **Fase 1 (terminada):** proyecto Next.js, cuestionario de perfil y generación de rutina con ~20 reglas escritas a mano, cada una con su justificación y referencias. Cada paso de la rutina muestra productos reales con foto (marca y nombre), elegidos de un catálogo curado a mano según sus ingredientes clave. El usuario elige un presupuesto y el motor elige productos que quepan en él. Sin base de datos: el perfil vive en el cliente.

- **Fase 2 (terminada, con pendientes en docs/decisiones.md):** Supabase (plan gratuito) para el catálogo de productos y precios, y cuentas con enlace mágico para guardar el perfil y la rutina. Las reglas siguen en el código. Los datos de salud no salen del navegador. El SQL se ejecuta a mano en el SQL Editor del panel (ver README).
- **Fase 3 (terminada, con pendientes en docs/decisiones.md):** scripts en Python (`pipeline/`) que buscan estudios en PubMed, los clasifican por nivel de evidencia y los proponen para revisión humana. Solo los aceptados llegan a la app. Los scripts nunca cambian por sí solos lo que recomiendan las reglas.

## Mercado

De momento la app es para España: solo se incluyen productos que se puedan comprar en España (farmacia, perfumerías, supermercados, tiendas online españolas). Los precios están en euros, son orientativos y llevan la fecha en que se comprobaron.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Tests: Vitest para la lógica de reglas
- Supabase (Postgres, plan gratuito) para el catálogo y las cuentas
- Python (solo biblioteca estándar en ejecución; pytest, mypy y ruff para desarrollo) para procesar PubMed, en `pipeline/`

El proyecto usa Next.js 16, que trae cambios respecto a versiones anteriores. Antes de usar una API de Next, consulta la documentación incluida en `node_modules/next/dist/docs/` (ver `AGENTS.md`).

## Comandos

- `npm run dev`: servidor de desarrollo
- `npm run build`: compilación de producción
- `npm run lint`: ESLint
- `npm run typecheck`: comprobación de tipos
- `npm test`: tests (Vitest)
- Python (desde `pipeline/`, con el entorno virtual `.venv` activado; ver `pipeline/README.md`): `pytest`, `mypy`, `ruff check`, y `python -m evidencia <comando>` para el pipeline de PubMed

## Normas de trabajo

- **TypeScript estricto:** `strict: true` y `noUncheckedIndexedAccess`. Nada de `any`; si algo es desconocido, `unknown` y validarlo. Los tipos del dominio (perfil, regla, paso de rutina) se definen en un solo sitio y se reutilizan.
- **Commits pequeños:** un cambio lógico por commit, con mensajes claros en español en imperativo (p. ej. "Añade el paso de edad al cuestionario"). El proyecto debe compilar y pasar los tests en cada commit.
- **Explicar las decisiones importantes:** antes de elegir una librería, cambiar la estructura de carpetas, modelar datos o fijar un criterio de las reglas, explicar a la usuaria qué alternativas hay, cuál se elige y por qué. Las decisiones de peso se apuntan en `docs/decisiones.md`.
- **Pedir aprobación del plan** antes de empezar cada fase o cambio grande.
- **Reglas con evidencia:** cada regla de recomendación lleva una justificación en lenguaje claro y, cuando exista, referencias (PMID o DOI) con su nivel de evidencia. No se inventan referencias: si no hay una verificada, se marca como pendiente.
- **Productos y marcas:** la interfaz pone primero el producto (foto, marca, nombre y para qué sirve, en lenguaje sencillo), y el ingrediente y la ciencia quedan en un desplegable "¿Por qué este producto?". Cada producto del catálogo tiene que existir de verdad. Su lista de ingredientes (INCI) se comprueba con una fuente, que se guarda junto con la fecha de la comprobación: Open Beauty Facts o, si no tiene la ficha completa, la web oficial de la marca en España o, si la marca no tiene web española, su web oficial europea (texto literal, en `scripts/catalogo/fichas-web.json`). No se inventan productos ni ingredientes, ni se copian listas de webs de terceros. Las fotos deben tener una licencia que permita usarlas (p. ej. Open Beauty Facts, CC BY-SA, citando la fuente); si no hay foto con licencia, el producto va sin foto (la app muestra un icono de la categoría), nunca con una foto de la web de la marca o de una tienda. Las recomendaciones salen de los ingredientes, no de las marcas: no hay patrocinios ni enlaces de afiliado salvo decisión explícita.
- **Lógica separada de la interfaz:** el motor de reglas es TypeScript puro (sin React), con tests, para poder moverlo después a la base de datos sin reescribir la UI.
- **Seguridad del usuario:** la app no diagnostica. Se muestra un aviso de que no sustituye a un dermatólogo, y ciertos casos (embarazo, acné severo, medicación como isotretinoína) derivan a consulta profesional en lugar de recomendar activos.
- **Datos de salud solo en el navegador:** embarazo/lactancia, medicación (isotretinoína) y cualquier otro dato de salud que se añada al perfil no se envían nunca al servidor ni a Supabase. Se añaden a `CAMPOS_SALUD` y se quitan con `quitarDatosDeSalud` antes de guardar. La base de datos también los rechaza (migración `sin_datos_de_salud`).
- **Python estricto:** tipos en todo el código, `mypy --strict` sin errores, `ruff` limpio. Lo que llega de fuera (XML de PubMed, JSON) se valida antes de usarse. Sin dependencias de ejecución fuera de la biblioteca estándar salvo decisión explícita. Los tests no usan la red: trabajan con respuestas de PubMed guardadas.
- **PubMed:** máximo 2 peticiones por segundo, sin correo ni datos de la usuaria (solo `tool=skincare-app`), con caché en disco fuera de git. La evidencia propuesta solo llega a la app si se acepta en la revisión humana; nunca se cambia una regla automáticamente.
- Interfaz y contenido en español.
