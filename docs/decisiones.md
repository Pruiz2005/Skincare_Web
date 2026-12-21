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

### Adapaleno y peróxido de benzoilo como avisos, no como productos
En España son medicamentos: el adapaleno necesita receta y el peróxido de benzoilo se vende en farmacia. La app los menciona en un aviso, pero no los recomienda como producto del catálogo.

### Perfil solo en el navegador (Fase 1)
El perfil se guarda en `localStorage`, validado al leerlo. No hay cuentas ni servidor hasta la Fase 2.

## Pendiente
- Comprobar los precios en tiendas españolas y pasarlos a `tipo: "comprobado"`.
- Ampliar el catálogo: faltan limpiadores baratos (menos de 10 €) para piel grasa o mixta, un sérum de niacinamida y un exfoliante BHA de dejar puesto.
- Revisar con regularidad las fórmulas, que las marcas cambian.
