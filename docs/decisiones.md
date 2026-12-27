# Decisiones del proyecto

Registro de las decisiones importantes: qué se eligió, qué alternativas había y por qué.

## 2026-12-21 · Fase 1

### Rangos de edad en lugar de edad exacta
Las recomendaciones cambian por etapas, no año a año, y así se guardan menos datos personales.

### Reglas en TypeScript, no en JSON
El compilador comprueba las condiciones y los efectos. Cada regla es un objeto con `aplica`, `efectos`, justificación, nivel de evidencia y referencias, y se puede pasar a Supabase en la Fase 2 sin tocar el motor (`aplicarReglas` recibe la lista de reglas como parámetro).

### Las reglas piden ingredientes y los productos los declaran
Las reglas no nombran marcas: piden "un sérum con retinoide" o "una hidratante que prefiera ceramidas". La elección del producto es un paso aparte (`seleccionarProductos`). Así las recomendaciones siguen siendo neutrales respecto a las marcas, y cambiar el catálogo no obliga a cambiar las reglas.

### Catálogo desde Open Beauty Facts
- **Por qué:** es una base de datos abierta con fotos e ingredientes (INCI) y licencias que permiten usarlos: imágenes CC BY-SA 3.0 y datos ODbL, citando la fuente. Las fotos de las webs de marcas o tiendas tienen copyright.
- **Cómo:** `scripts/catalogo/generar-catalogo.mjs` lee las fichas guardadas en `fichas-obf.json` y detecta en el INCI los ingredientes clave y si lleva perfume. A mano solo se escriben el nombre comercial, la descripción, los tipos de piel, el precio y dónde se compra.
- **Se descartaron** los productos cuya ficha no tenía INCI o lo tenía mal transcrito (texto de OCR ilegible).
- **Limitaciones:** las fichas pueden corresponder a una fórmula antigua, y los precios son estimaciones (`precio.tipo = "estimado"`) que hay que comprobar en tiendas españolas.

### Presupuesto: total de la rutina, con prioridades
El usuario elige cuánto gastar en total (comprar todos los productos una vez). Si no llega, se quitan primero los pasos no esenciales de menor prioridad, y nunca se quitan limpiador, hidratante ni protector solar. Los pasos se recorren por prioridad y cada uno recibe el mejor producto que deje dinero suficiente para los que faltan. Las alternativas que se muestran caben en el presupuesto si se cambian por la recomendada.

### Seguridad: reglas al final del orden
Las reglas de embarazo, isotretinoína, menores de 18 e introducción gradual se aplican las últimas y excluyen ingredientes. Un producto que contenga un ingrediente excluido no se recomienda nunca, ni siquiera como alternativa (hay tests que lo comprueban).

### Avisos que dependen de la rutina final
Un aviso puede llevar una condición (`siRutinaFinal`) que se comprueba al terminar, cuando ya se han quitado los pasos por seguridad, por introducción gradual o por presupuesto. Así el consejo de repartir los tratamientos (R17) solo sale si la rutina lleva de verdad retinol y otro tratamiento.

### Adapaleno y peróxido de benzoilo como avisos, no como productos
En España son medicamentos: el adapaleno necesita receta y el peróxido de benzoilo se vende en farmacia. La app los menciona en un aviso, pero no los recomienda como producto del catálogo.

### Perfil solo en el navegador (Fase 1)
El perfil se guarda en `localStorage`, validado al leerlo. No hay cuentas ni servidor hasta la Fase 2.

## 2026-12-21 · Fase 2 (Supabase)

### Solo el plan gratuito y solo claves públicas
La app no tiene financiación. Se usa el plan gratuito de Supabase y la app solo conoce la URL y la clave publicable. Lo que cada uno puede leer o escribir lo decide la seguridad por filas (RLS) de la base de datos. `validarConfig` rechaza una clave secreta por si se pone por error.

### El SQL se ejecuta en el panel, sin CLI ni clave secreta
Las migraciones (`supabase/migrations/`) y la carga del catálogo (`supabase/semilla/productos.sql`) se pegan en el SQL Editor del panel. Alternativa descartada: un script de Node con la clave service_role, que habría que guardar en el ordenador y que salta la RLS. El SQL de carga lo genera el mismo script que `src/data/productos.ts`, y un test comprueba que los dos tienen los mismos productos y precios.

### Productos y precios en tablas separadas
Un producto puede tener varios precios con su fecha y si es estimado o comprobado; la app usa el más reciente. Así queda el historial cuando se comprueben los precios en tiendas.

### Catálogo leído en el servidor, con caché y respaldo
La página `/rutina` lee el catálogo en el servidor con `"use cache"` (una hora) y lo pasa a la parte del navegador. Cada fila se valida antes de convertirla en `Producto`: una fila mal formada se descarta con un aviso en la consola. Si Supabase falla o está vacío (los proyectos gratuitos se pausan tras una semana sin uso), se usa `src/data/productos.ts` y se reintenta a los pocos minutos.

### Cuentas con enlace mágico, en el navegador
El inicio de sesión es un enlace por correo (sin contraseña), con el flujo PKCE de `supabase-js` y la sesión guardada en el navegador. Alternativa descartada por ahora: sesión en cookies con `@supabase/ssr` y `proxy.ts`, que solo hace falta si el servidor tiene que leer datos del usuario; de momento solo el navegador guarda la rutina. Sin cuenta, la app funciona igual que en la Fase 1. El correo gratuito de Supabase permite pocos envíos por hora; basta para pruebas.

### Perfiles y rutinas: cada usuario solo ve lo suyo
`perfiles` guarda las últimas respuestas del cuestionario (una fila por usuario) y `rutinas_guardadas` cada rutina con los productos elegidos y el total. Las políticas RLS solo dejan leer y escribir las filas propias, y quien no ha iniciado sesión no tiene ningún permiso.

### Los datos de salud se quedan en el navegador
Decisión de Paloma (2026-12-21). Embarazo/lactancia y tratamiento con isotretinoína son datos de salud (RGPD, art. 9): guardarlos exigiría un consentimiento explícito y medidas adicionales. Por eso nunca se envían al servidor.
- **En el código:** `quitarDatosDeSalud` (en `src/lib/dominio/perfil.ts`) se aplica antes de guardar el perfil y la rutina. Los tests usan un perfil con esos campos a `true` y fallan si alguno llega a enviarse.
- **En la base de datos:** la migración 3 borra los que hubiera y añade restricciones `check` que rechazan cualquier fila que los incluya. Un test comprueba que la migración bloquea exactamente los campos de `CAMPOS_SALUD`.
- **Consecuencia:** la rutina guardada conserva los productos elegidos, que ya tienen en cuenta esas respuestas. Si el usuario entra desde otro dispositivo y se le genera una rutina nueva a partir del perfil de su cuenta, habrá que volver a hacerle esas dos preguntas, porque el servidor no las conoce.
- **Corrección:** la primera versión de la Fase 2 sí guardaba esos datos en el perfil. Se corrigió antes de usarla con datos reales.

## 2026-12-21 · Fase 3 (evidencia desde PubMed)

### Los scripts proponen, una persona decide
Los scripts buscan y clasifican estudios, pero solo llegan a la app los que Paloma acepta en la revisión. Ningún proceso automático cambia lo que recomienda una regla: eso sigue siendo un cambio de código revisado. En una app de salud, un error de clasificación no debe convertirse en una recomendación.

### API de PubMed con la biblioteca estándar, sin correo
Se usan las E-utilities del NCBI con `urllib` (alternativa descartada: Biopython, una dependencia más para una API sencilla). Sin correo ni clave de API (decisión de Paloma): como mucho 2 peticiones por segundo (el límite sin clave es 3) y solo `tool=skincare-app` como identificación. Respuestas en caché en disco, fuera de git.

### La evidencia vive en un JSON del repositorio
`pipeline/datos/evidencia.json` guarda candidatos, revisiones y notas. De él se generan `src/data/evidencia.ts` y un SQL para pegar en Supabase. Alternativa descartada: escribir directamente en Supabase, que exigiría la clave secreta en el equipo (ver Fase 2). Así cada cambio de evidencia queda en git y se puede revisar.

### Nivel de evidencia según el tipo de estudio, sin IA
Cada estudio guarda su tipo, tal como lo marca PubMed (guía o declaración de consenso, metaanálisis, revisión sistemática, ensayo aleatorizado, revisión narrativa), y se traduce a la escala que ya usan las reglas: guía, metaanálisis, revisión sistemática o ensayo aleatorizado → `alta`; revisión narrativa → `moderada`. Los demás tipos (estudios de laboratorio, casos, cartas) no se proponen. `consenso` sigue siendo solo para reglas sin estudios específicos. Corrección sobre el plan inicial, que proponía una escala nueva (alta/moderada/baja) distinta de la de las reglas. Alternativa aplazada: clasificar o resumir con un modelo de IA (tiene coste y puede equivocarse); por eso la revisión humana es obligatoria (un ensayo pequeño o de mala calidad puede salir como `alta`).

### La app lee la evidencia de un archivo generado, no de Supabase
`python -m evidencia exportar` genera `src/data/evidencia.ts` con los estudios aceptados (sin resúmenes ni notas internas). Cambio sobre el plan aprobado, que también preveía una tabla en Supabase: nadie la leería (la evidencia solo cambia al revisar, y eso ya queda en git) y obligaría a pegar otro SQL a mano. Se añadirá cuando las reglas pasen a la base de datos. Los tests comprueban que el archivo está al día con `evidencia.json` y que sus reglas, ingredientes y tipos existen en la app.

### Revisión: Claude propone, Paloma aprueba
Decisión de Paloma (2026-12-21), al ver que juzgar estudios exige formación científica. Claude lee cada candidato y propone aceptar o descartar con un motivo en lenguaje sencillo; Paloma aprueba la tanda o la cambia. Cada decisión lleva una nota que dice quién la propuso y quién la aprobó. Criterios: se acepta lo que trata de cuidado cosmético de la piel y respalda alguna regla; se descartan enfermedades fuera del alcance de la app (cáncer, dermatitis atópica, incontinencia…), tratamientos con receta u orales, otras técnicas (acupuntura, láser) y versiones antiguas de revisiones actualizadas. Claude no es dermatóloga: conviene que un profesional sanitario revise lo aceptado antes de publicar la app.

### Revisiones de nivel moderado: decide Claude
Decisión de Paloma (2026-12-22): las revisiones narrativas (nivel moderado) que quedan las acepta o descarta Claude con los mismos criterios, sin que Paloma apruebe cada tanda. La nota de cada decisión dice que la tomó Claude sin aprobación. Por eso la revisión de un profesional sanitario antes de publicar la app es aún más necesaria.

### Ingredientes de cada estudio, corregidos a mano
Decisión de Paloma (2026-12-22). Los ingredientes de un estudio salían solo de las búsquedas en que aparece, y muchas estudian varios a la vez: 9 de los 13 estudios que contaban para el zinc ni lo nombraban en el resumen. Ahora cada estudio puede llevar una corrección con su motivo (campo `correccion` de `evidencia.json`), que manda sobre las búsquedas. Alternativas descartadas: detectar los ingredientes por palabras (nombrar no es demostrar que funciona) y afinar solo las búsquedas (no arregla los casos sueltos).

Criterios: cuenta si el estudio evalúa el ingrediente o concluye a su favor; no cuenta si solo aparece en una lista, si es la crema de comparación, si el resultado es desfavorable o si los autores no ven un beneficio claro. Las fórmulas combinadas cuentan, con una nota. Los peelings de consulta no cuentan para el salicílico ni los AHA, y los retinoides de receta para el acné no cuentan para los retinoides cosméticos. Primera revisión: 69 estudios corregidos (propuesta de Claude, aprobada por Paloma), leyendo solo los resúmenes, no los artículos completos. El zinc pasa de 13 estudios a 1 y la niacinamida, de 33 a 19.

### Revisión en la terminal
Un comando interactivo en lugar de una página de administración, que exigiría roles y permisos nuevos.

## 2026-12-21 · Ampliación del catálogo

### Ingredientes desde la web oficial de la marca, sin foto
Decisión de Paloma. Open Beauty Facts no tiene ficha completa de muchos productos baratos que se venden en España (The Ordinary, Garnier, Deliplus…). Si falta, la lista de ingredientes se copia literalmente de la web oficial de la marca en España y se guarda con su dirección y la fecha en `scripts/catalogo/fichas-web.json`; el generador detecta los ingredientes clave igual que con Open Beauty Facts. Esos productos van sin foto, porque las fotos de las marcas no tienen licencia libre: la app muestra un icono de la categoría. Alternativas descartadas: limitarse a Open Beauty Facts (no resolvía el hueco de productos baratos) y copiar listas de webs de terceros como INCIDecoder (no son la fuente original). Más adelante se pueden subir fotos propias a Open Beauty Facts. El código de barras pasa a ser opcional, porque las webs de las marcas no siempre lo muestran.

### Web oficial europea si la marca no tiene web española
Decisión de Paloma (2026-12-22), al añadir productos de Sephora con muchas opiniones: si una marca vende en España pero no tiene web española (Youth To The People, First Aid Beauty, Dr. Jart+, The INKEY List), vale su web oficial europea, porque la fórmula europea es la que se vende aquí. Nunca la de EE. UU. ni otros países, cuyas fórmulas pueden ser distintas. Como las webs cargan la lista con JavaScript y no se puede descargar automáticamente, Paloma copia la lista y la dirección desde su navegador y Claude la guarda literal.

## 2026-12-22 · Rediseño visual

### Estilo holográfico claro
Decisión de Paloma: fondo claro con degradados iridiscentes (rosa, lila, celeste, menta), superficies de cristal esmerilado y brillos suaves, con la tipografía Sora en los títulos. Alternativas descartadas: oscuro neón (más llamativo, pero transmite menos calma y cuesta más mantener la legibilidad), claro y oscuro a la vez (casi el doble de trabajo) y minimalista de laboratorio (serio, menos llamativo).

### Animaciones sin librería
CSS y el componente `<ViewTransition>` de React 19.3 (ya incluido) para deslizar las preguntas del cuestionario, cambiar de mañana a noche y pasar de una página a otra; las apariciones al hacer scroll usan animaciones de CSS ligadas al scroll. Alternativa descartada: Motion (antes framer-motion), más cómoda para animaciones complejas pero con unos 35 KB más y una dependencia que no hace falta. En navegadores sin soporte todo funciona igual, sin animar. Con «reducir movimiento» activado en el dispositivo, las animaciones se apagan.

### Envases recortados en la portada y en la rutina
La portada enseña productos reales del catálogo. Casi todas las fotos de Open Beauty Facts son caseras, así que solo se usan ocho, con el fondo recortado siguiendo un contorno dibujado a mano (`scripts/recortes/`). La licencia CC BY-SA 3.0 lo permite citando la fuente, indicando el cambio y con la misma licencia (`public/recortes/LICENCIA.md`). Descartadas: fotos con marca de agua de una tienda, fotos de una pantalla y las de muy poca resolución. Alternativas: borrar el fondo con IA (otra dependencia y peores bordes), fotos de las marcas (sin licencia) o envases inventados (engañoso). Salir en la portada no es una recomendación ni un patrocinio.

### La noche se abre desde el interruptor
Al pasar a la rutina de noche, un cielo oscuro se abre en círculo desde el botón y la rutina «amanece» o «se pone». Las tarjetas siguen claras para que se lean bien. Al elegir otro producto, su foto vuela hasta el sitio de la grande. Todo con CSS y `<ViewTransition>`, sin librerías.

### Portada con scroll, esfera del test y neceser
- **Día y noche en la portada:** la animación avanza con el scroll. Al principio era solo CSS (`animation-timeline`), pero muchos móviles no lo admiten y veían una portada quieta. Ahora un componente pequeño (`MotorScroll`) escribe el avance en una variable CSS y todos los dispositivos ven lo mismo. Con «reducir movimiento», los dos momentos salen uno debajo del otro. Alternativa descartada: una librería de animación.
- **Esfera del test:** es un dibujo que cambia con el tipo de piel, las preocupaciones y los objetivos. Es decorativo, no un diagnóstico, y no usa datos de salud (embarazo, medicación). Los granos y manchas se dibujan suaves a propósito, para no resultar desagradables.
- **Neceser:** se anima una sola vez al terminar el test y se puede saltar. La marca para saberlo (`sessionStorage`) no contiene respuestas. Después queda una tira con los productos que lleva a cada paso y avisa de los pasos sin producto adecuado.

### Compartir la rutina
Al final de la rutina se puede enviar por WhatsApp, por correo, con el menú de compartir del móvil o copiando el texto. El mensaje se crea en el navegador; la función que lo escribe recibe solo pasos y productos, nunca el perfil, así que no puede filtrar datos de salud.

Lleva un enlace (`/r/…`) que enseña la rutina con fotos y, en WhatsApp y otras apps, una **tarjeta con el neceser**, pedida por Paloma. Los productos van dentro del enlace como códigos cortos: no se guarda nada en una base de datos. A cambio, el alojamiento ve esos códigos cuando alguien abre el enlace; se explica en la página de privacidad. La página no se indexa. La tarjeta cita la licencia de las fotos. Alternativas descartadas: guardar cada rutina en Supabase (más datos que proteger) y enviar solo una imagen (no funciona desde el botón de WhatsApp y no lleva a la web).

### Casi todas las fotos, recortadas
Se amplían los recortes de ocho a 38 de las 46 fotos, para que el catálogo se vea uniforme. A 112 px, que es como salen en la rutina, valen también fotos pequeñas o imperfectas que se habían descartado para la portada; en la portada siguen solo las mejores. Se quedan sin recortar ocho: envases transparentes con la mano detrás, fotos con dedos encima, la que tiene marca de agua de una tienda y las que enseñan la parte de atrás tumbada. Siguen sin foto siete productos. Tres la han conseguido con fotos caseras de Open Beauty Facts de otra ficha del mismo producto (`FOTOS_OBF` en el generador). KORRES, fresh y Clinique Moisture Surge se descartan: lo que hay allí son fotos de estudio, casi seguro de la marca, aunque la ficha diga que son libres. Tampoco se usan fotos de Google Imágenes: encontrarlas no da permiso para usarlas.

### Avisos importantes a la vista, consejos plegados
Los avisos de nivel «importante» (embarazo, isotretinoína, acné grave, menores…) se ven siempre. Los de nivel «info» van en un desplegable que dice cuántos hay. Alternativa descartada: plegarlo todo, porque alguien podría no leer un aviso de seguridad.

### La rutina se ve por momentos
Un interruptor mañana/noche muestra un momento cada vez, como una línea de tiempo, en lugar de las dos columnas de antes: en el móvil ya se veían una debajo de otra y así cada rutina se lee como una secuencia.

## 2026-12-22 · Opiniones de clientes

### Opiniones aparte de la evidencia
Decisión de Paloma: la app muestra lo que opinan quienes han usado los productos, a partir de su trabajo anterior con reseñas de Sephora ([Pruiz2005/Sephora](https://github.com/Pruiz2005/Sephora)). Las opiniones no son evidencia científica (quien escribe suele estar muy contento o muy enfadado, algunas reseñas vienen de productos regalados, son de EE. UU. y de 2008 a 2023), así que se muestran en un bloque propio, después de los estudios, con ese aviso, y no intervienen en el motor de reglas.

### Una opinión real por producto, no cifras
Decisión de Paloma, que sustituye a la anterior («solo cifras, nunca textos»): los porcentajes eran casi iguales en todos los productos y decían poco. Ahora cada producto enseña un fragmento corto (25 palabras como mucho) de una reseña real, traducido al español, con el tipo de piel y el año. Si hay varias, sale la de alguien con el mismo tipo de piel. Datos: «Sephora Products and Skincare Reviews» (Nady Inky, Kaggle, CC BY 4.0), con los CSV fuera de git (`pipeline/datos-externos/`).

**Riesgo conocido:** los textos son de quienes los escribieron y no es seguro que quien publicó el conjunto pudiera ceder sus derechos. Usar fragmentos cortos y citar la fuente reduce el riesgo, no lo elimina.

### Decir siempre de qué producto habla la opinión
Casi todo el catálogo es de farmacia y supermercado y no está en Sephora EE. UU. Solo cuatro productos (de Korres, Fresh, The INKEY List y Clinique; correspondencias a mano en `pipeline/datos/opiniones-catalogo.json`) tienen opiniones propias. Los demás enseñan una sobre otro producto que destaca el mismo ingrediente, con su nombre encima de la cita y avisando de que no es el recomendado. Las críticas al olor, la textura, el envase o el precio solo se usan en opiniones del propio producto. Si no hay ninguna adecuada, no sale nada.

### Elegidas y traducidas a mano, comprobadas por un script
La lista (`pipeline/datos/opiniones-elegidas.json`) la propuso Claude y la aprobó Paloma el 2026-12-22, con dos ajustes por los que Claude cambió después diez opiniones. Incluye críticas además de elogios, y no usa reseñas que prometan curar algo, den consejos médicos o digan venir de un producto regalado. `python -m opiniones preparar` comprueba que cada fragmento está tal cual en una sola reseña de ese producto, que no se repite y que el ingrediente coincide. No se puede comprobar que cada persona usara el producto, y la app lo dice.

## 2026-12-22 · Versión de prueba publicada

### Vercel, plan gratuito y sin cuentas
La versión de prueba está en https://skincare-web-wine.vercel.app, conectada al repositorio: cada cambio en `main` se publica solo. Se compila sin las variables de Supabase, así que no hay cuentas y el catálogo sale del archivo. Se eligió Vercel porque Next.js funciona allí sin configuración. Alternativas: Netlify y Cloudflare (más cosas que adaptar) y GitHub Pages (solo archivos estáticos, obliga a cambiar el catálogo y las fotos).

### Aviso visible y fuera de los buscadores
Mientras `VERSION_PRUEBA` (`src/lib/version-prueba.ts`) sea `true`, todas las páginas avisan de que ningún profesional sanitario ha revisado las recomendaciones y llevan `noindex`. No se usa `robots.txt` para bloquear el rastreo, porque los buscadores no podrían leer el `noindex`. La web no es privada: la puede abrir cualquiera que tenga el enlace.

### Página de privacidad
`/privacidad` explica en lenguaje sencillo qué se guarda y dónde. El apartado de cuentas cambia solo según esté o no configurado Supabase. Es un borrador, no está revisado legalmente. Si se añade analítica (también la de Vercel), hay que cambiarla antes.

## 2026-12-25 · Web y API separadas

Las rutas de archivos de las decisiones anteriores son las de antes de este cambio: `src/lib/dominio` es ahora `packages/contrato`, `src/lib/motor` es `packages/motor`, `src/data` es `apps/api/src/datos` y el resto de `src` está en `apps/web/src`.

### Dos aplicaciones y un contrato, en un solo repositorio
La web (`apps/web`) y la API (`apps/api`) se publican por separado y solo comparten `packages/contrato`: tipos y validación de lo que se intercambian. ESLint impide que una importe a la otra. Alternativas: solo separar carpetas dentro de Next.js (web y servidor se seguirían publicando juntos) o dos repositorios (obliga a versionar y publicar el contrato aparte; no compensa para una persona).

### El motor sigue en el navegador
Necesita saber si hay embarazo o isotretinoína, y esos datos no salen del navegador. A cambio, cambiar una regla obliga a publicar la web.

### Quien recibe, valida
Como cada parte se publica por su cuenta, pueden convivir versiones distintas. La web descarta lo que no entiende: un producto con un ingrediente desconocido no se recomienda, porque el motor no podría excluirlo. La API hace lo contrario y rechaza cualquier campo de más, así que un dato de salud no entra aunque se añada otro en el futuro.

### API con Hono
Es una librería pequeña que funciona en Node, Vercel y otros alojamientos, así que la API no queda atada a Next.js. Alternativas: rutas de Next.js (otra aplicación Next solo para servir JSON) o Express (más antigua, con peor soporte de tipos). Se empaqueta con esbuild en el formato de Vercel (Build Output API).

### La evidencia viaja resumida
La API envía el recuento de estudios por ingrediente, que es lo que se enseña, y no la lista completa. Antes, los 199 estudios se descargaban en cada navegador.

### Si la API falla
La web guarda en caché las respuestas y falla al compilar si la API no responde, en vez de publicar páginas vacías. La API usa su archivo de respaldo si falla Supabase.

### Agentes de frontend y backend
Los cambios que tocan las dos partes los reparte la sesión principal entre dos subagentes de Claude Code (`.claude/agents/`), cada uno con su carpeta. Alternativa: equipos de agentes, que hablan entre sí pero gastan más. Los límites de carpeta son instrucciones que revisa la coordinadora, no un bloqueo.

## 2026-12-27 · Asistente

### Respuestas preparadas, sin IA generativa
Paloma no quiere costes. El asistente (`/asistente`) reconoce palabras, busca en el catálogo y contesta dudas escritas a mano. Alternativas descartadas: la API de Claude (se paga por uso), un modelo dentro del navegador (descarga grande y más errores en temas de piel) y planes gratuitos de otras empresas (límites y condiciones que pueden cambiar). La página dice que no es una IA.

### Todo ocurre en el navegador
En un chat se escriben datos de salud sin pensarlo ("estoy embarazada"). La lógica está en `packages/motor/src/asistente` y no usa la red: lo escrito no se envía ni se guarda, y se pierde al salir de la página.

### La seguridad va primero y usa las mismas reglas
Antes de buscar nada se mira si hay que derivar a un profesional (embarazo, medicación, acné grave, lesiones, alergias, reacciones graves). Lo contado se recuerda durante la conversación. Qué ingredientes se excluyen lo deciden R18, R19 y R20, sin una lista aparte. Como solo reconoce palabras, puede no detectar un caso contado de otra forma.

### Si no sabe, lo dice
Una pregunta sin respuesta preparada no se contesta con una lista de productos. Las dudas citan las reglas en las que se basan; si no hay ninguna, se avisa.

### Enlaces de compra: web oficial o búsqueda neutral
"Web oficial" solo sale si ya teníamos comprobada la página de la marca (10 productos). Para todos hay "Buscar tiendas", que abre Google con el nombre del producto: no favorece a ninguna tienda y no caduca. Sin afiliados.

## 2026-12-27 · Más evidencia

### Sin revisión de un profesional sanitario
Decisión de Paloma: no se cuenta con un dermatólogo, así que la app se apoya solo en estudios publicados. La web lo dice en todas las páginas y sigue derivando los casos delicados. Sustituye a lo anotado antes sobre esperar a esa revisión.

### Europe PMC como segundo buscador
En una búsqueda de prueba, solo 11 de 637 estudios de Europe PMC no estaban en PubMed: lo que aporta es otro orden de pertinencia. Por eso solo se usa para encontrar artículos (`fuente = "europepmc"` en `consultas.toml`), y los datos y las retractaciones se leen siempre de PubMed. Descartados: OpenAlex (su uso sin clave comparte un cupo diario pequeño y clasifica peor el tipo de estudio) y ClinicalTrials.gov (registra ensayos, no conclusiones revisadas).

### Los estudios los decide Claude, también los de nivel alto
Delegado por Paloma. De los 265 candidatos nuevos se aceptan 85, leyendo los resúmenes, no los artículos completos. Se descartan los que no tienen grupo de control, los que no tienen resumen y los de recetas, láser o inyecciones. Total: 285 (también se acepta uno antes descartado, como resultado en contra).

### La app enseña también los resultados en contra
Campo `limite` de `evidencia.json`: una frase y los ingredientes a los que afecta. Sale en "¿Por qué este producto?" con el enlace al estudio y no cuenta como respaldo.

### Niveles de las reglas
R06 y R21 pasan de consenso a moderada, con ensayos pequeños citados. R03 y R17 siguen en consenso, pero ya citan un estudio. Ninguna cambia lo que recomienda.

### Ingredientes estudiados que no se añaden
Bakuchiol (12 de 15 ensayos sin grupo de control), péptidos en crema (el beneficio demostrado viene sobre todo de los orales) y ectoína (prometedora, pero con pocos estudios y casi todos en dermatitis atópica). El ácido tranexámico ya entraba como activo antimanchas y ahora tiene más respaldo.

### Catálogo de 53 a 97 productos
- **Ingredientes:** casi todos de la web oficial de la marca en España, porque Open Beauty Facts no tiene la lista completa o está mal leída. Las fotos siguen siendo solo de colaboradores de Open Beauty Facts; las que parecen de estudio se descartan y sale el icono.
- **Precios:** `comprobado` si se vio ese producto en una tienda española o en la web de la marca en España; `estimado` si el tamaño, la versión o el código de barras no coincidían. De las tiendas solo se toma si se vende y a qué precio. Cada producto lleva su fecha: los 53 anteriores conservan la suya.
- **Ácidos exfoliantes:** el generador falla si un AHA está entre los primeros ingredientes y no se declara, porque de eso depende a quién se le excluye. Los restos de salicílico o retinol no se ocultan, aunque no sean el motivo de compra: por seguridad cuentan.
- **Descartados:** los dos protectores fluidos de CeraVe y Cetaphil Crema Espuma (su web repite la lista de otro producto), Toleriane Sensitive Crema (la lista parece de un jabón), Azelac de Sesderma (casi todo es un derivado del azelaico), C-VIT de Sesderma (lleva un resto de retinol: saldría como tratamiento con retinol), el peeling al 30 % de The Ordinary (demasiado fuerte) los de Eucerin (no se pudo leer la lista completa) y Nivea Sun Facial Sensitive (ver abajo).

### Fotos que faltaban
- **Fuente:** solo Open Beauty Facts (CC BY-SA 3.0). No se cogen de Google Imágenes: salir en el buscador no da permiso, y casi todas son de las marcas o de las tiendas. En Wikimedia Commons se hizo una búsqueda por marcas y no salió ninguna.
- **Añadidas y recortadas:** 10. Cinco tienen el mismo código de barras que el producto; las otras cinco (tres de Cetaphil, Rosaliac AR y Neutrogena) son el mismo producto por nombre, con el envase de otro país o tamaño.
- **Descartadas:** las que parecen de estudio (Clinique, fresh, KORRES, Nivea Derma, Neutrogena en tubo, Effaclar Micro-Exfoliante), Anthelios Oil Control (envase antiguo) e Hyalu B5 (otra versión).
- **Al regenerar:** los recortes antiguos salieron de originales más pequeños; con los de tamaño completo cambian. Se han dejado como estaban.

### Ilustraciones propias para productos sin foto
- **Qué son:** dibujos hechos en código (`IlustracionEnvase`), con el tipo de envase y uno o dos colores. Sin logos ni texto y sin copiar la etiqueta. La imagen no lleva rótulo (decisión de Paloma); que es una ilustración se dice en «¿Por qué este producto?» y en el texto para lectores de pantalla.
- **Por qué:** las capturas de fotos de marcas o tiendas no se pueden publicar, y el icono decía poco. Los 31 productos sin foto tienen el suyo. La forma del envase se miró en la web de la marca o en Open Beauty Facts, solo como referencia. El icono queda para los productos que se añadan sin dibujo.
- **Si llega una foto con licencia,** sale la foto y no el dibujo.

### Informes oficiales de seguridad
- **AEMPS, protectores solares (notas COS 05/2024 y 09/2024):** se miraron los nombres del catálogo en las dos notas. Nivea Sun Protección Facial Sensitive SPF 50 tuvo un lote retirado (32032276). El que se vende ahora parece otra fórmula, pero no se pudo confirmar su venta con el código de barras: no se añade. De Vichy e ISDIN salen otros protectores, no los nuestros.
- **Retinol:** el Reglamento (UE) 2024/996 restringe el retinol, el acetato y el palmitato de retinilo, tras la opinión del comité europeo SCCS de octubre de 2022. Según los resúmenes consultados, el máximo es del 0,3 % en la cara; no se pudo abrir el texto oficial. Por eso no se añaden los retinoles de más del 0,3 %. El ensayo que cita la regla R10 usó un 0,4 %.

## Pendiente
- Leer en el texto oficial del Reglamento (UE) 2024/996 el límite del retinol y sus fechas, y decidir si la app lo explica.
- Repetir de vez en cuando la búsqueda del catálogo en las alertas de cosméticos de la AEMPS.
- Asistente: comprobar y añadir la web oficial de los productos que no la tienen.
- Antes de quitar el modo de prueba: revisión sanitaria, y revisión legal de la página de privacidad (con quién es responsable y un contacto).
- Comprobar en tiendas españolas los precios que siguen como `estimado` y pasarlos a `tipo: "comprobado"`.
- Catálogo: hacer fotos propias de los productos sin foto (ingredientes tomados de la web de la marca) y subirlas a Open Beauty Facts.
- Volver a aplicar `supabase/semilla/productos.sql` en el SQL Editor cada vez que cambie el catálogo.
- Revisar con regularidad las fórmulas, que las marcas cambian.
- Opiniones: añadir al catálogo productos con muchas reseñas en Sephora que también se vendan en España (con su comprobación de ingredientes) y enlazarlos en `pipeline/datos/opiniones-catalogo.json`.
- Opiniones: en la revisión legal, consultar si se pueden mostrar fragmentos traducidos de reseñas de terceros.
- Fase 2: mostrar las rutinas guardadas y cargar el perfil de la cuenta al entrar desde otro dispositivo (volviendo a preguntar embarazo e isotretinoína, que no están en el servidor).
- Fase 3: revisados todos los candidatos: los de nivel alto el 2026-12-21 (propuesta de Claude, aprobada por Paloma) y las 232 revisiones narrativas de nivel moderado el 2026-12-22 (decididas por Claude sin aprobación: 108 aceptadas, 124 descartadas). Entonces había 181 estudios aceptados. **Antes de publicar la app, un profesional sanitario debe revisar lo aceptado.** Las 15 referencias de la Fase 1 se aceptaron al migrarlas, sin revisión de Paloma.
- Fase 3: PMID 16243460 aplazado: el retinol en crema apenas pasa a la sangre. Decidir si la explicación de R18 (sin retinoides en el embarazo) menciona este matiz; la regla se mantiene por precaución.
- Fase 3: al aceptar estudios nuevos, comprobar sus ingredientes y corregirlos si hace falta (tecla `i` en `revisar`).
- Fase 3: mirar en el texto completo si los PMID 31392722 y 25890456 (azelaico) y 40072791 y 28917452 (filtros solares) respaldan el ingrediente que se les quitó porque el resumen no lo menciona.
- Fase 3: búsquedas de glicerina, urea, escualano, pantenol y centella añadidas el 2026-12-22. Las 26 revisiones narrativas ya están decididas por Claude (6 aceptadas, 20 descartadas). Los 51 de nivel alto, según la propuesta de Claude aprobada por Paloma: 12 aceptados y 39 descartados. En total hay 199 estudios aceptados. Resultado contrario a tener en cuenta: PMID 11737814 (la glicerina no redujo la pérdida de agua más que el placebo); la app solo cuenta estudios a favor, así que no se ve.
- Fase 3: el escualano sigue sin estudios que lo respalden, ni en PubMed ni en Europe PMC (el escualeno, más estudiado, es otra molécula).
- Fase 3: las reglas no cambian de nivel solas. Cuando haya más estudios aceptados, revisar a mano si alguna regla de consenso puede subir a moderada o alta.
