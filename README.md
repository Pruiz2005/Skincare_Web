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

## Estructura

- `src/lib/dominio/`: tipos del dominio (perfil, ingredientes, producto, rutina, regla) y textos de la interfaz.
- `src/lib/motor/`: reglas, referencias, aplicación de reglas y selección de productos con presupuesto.
- `src/data/productos.ts`: catálogo generado con `scripts/catalogo/generar-catalogo.mjs`.
- `src/app/`: portada, cuestionario (`/cuestionario`) y resultado (`/rutina`).
- `docs/decisiones.md`: decisiones importantes y tareas pendientes.

Fotos e ingredientes de productos: [Open Beauty Facts](https://world.openbeautyfacts.org) (imágenes CC BY-SA 3.0, datos ODbL).

Esta aplicación ofrece información general y no sustituye la consulta con un dermatólogo.
