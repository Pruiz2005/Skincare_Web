# Pipeline de evidencia (Fase 3)

Scripts en Python que buscan estudios en PubMed y Europe PMC, los clasifican por tipo de estudio y los proponen para revisión. Solo los estudios aceptados llegan a la app. Las decisiones están en `docs/decisiones.md`.

## Preparar el entorno (una vez)

Desde la carpeta `pipeline/`:

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -e ".[dev]"   # en macOS/Linux: .venv/bin/python
```

## Comprobaciones

```bash
.venv/Scripts/python -m pytest
.venv/Scripts/python -m mypy
.venv/Scripts/ruff check .
```

Los tests no usan la red: trabajan con respuestas de PubMed guardadas en `tests/datos/`.

## Uso

Todos los comandos se ejecutan desde `pipeline/` con `.venv/Scripts/python -m evidencia <comando>`:

| Comando | Qué hace |
|---|---|
| `buscar` | Ejecuta las búsquedas de `datos/consultas.toml` y añade a `datos/evidencia.json` los candidatos nuevos, pendientes de revisión. Nunca borra nada ni toca lo ya revisado. `--consulta ID` para una sola. |
| `revisar` | Muestra los candidatos uno a uno (primero guías, luego metaanálisis, revisiones sistemáticas, ensayos y revisiones) con su resumen. Teclas: `a` aceptar, `d` descartar, `l` luego, `n` nota, `i` corregir los ingredientes, `s` saltar, `q` salir. Se guarda tras cada decisión. Filtros: `--regla R09`, `--consulta ID`, `--solo-alta`, `--aplazados`, `--todos`. |
| `anadir PMID… --consulta ID` | Añade artículos concretos que las búsquedas no encuentran. `--tipo revision` (u otro) si PubMed no marca bien el tipo; explícalo en la nota al revisar. |
| `ingredientes PMID… --son LISTA --nota "motivo"` | Corrige los ingredientes que respalda un estudio (`--son urea,glicerina` o `--son ninguno`). `--automatico` quita la corrección. |
| `exportar` | Genera `apps/api/src/datos/evidencia.ts` con los aceptados no retractados. `--comprobar` solo verifica que está al día. |
| `comprobar` | Vuelve a mirar en PubMed (sin caché) si algún estudio aceptado se ha retractado. Termina con error si lo hay. |

### Flujo habitual

1. `buscar` (por ejemplo, cada pocos meses).
2. `revisar --solo-alta` y, cuando haya tiempo, `revisar`.
3. `comprobar` y `exportar`.
4. Desde la raíz: `npm test`. Si falla un test de `referencias.test.ts`, una regla cita un estudio que ya no está aceptado o se ha retractado: hay que revisar esa regla.
5. Commit de `pipeline/datos/evidencia.json` y `apps/api/src/datos/evidencia.ts`.

### Qué significa aceptar un estudio

Que es un estudio válido y pertinente para las reglas de las búsquedas en que apareció. Cuenta para los ingredientes que esas búsquedas estudian (campo `ingredientes` de `consultas.toml`), salvo que se corrijan a mano (campo `correccion` de `evidencia.json`), y la app lo muestra como "Lo respaldan N estudios que hemos revisado". Aceptar un estudio **no cambia ninguna regla**: eso se hace en el código, a mano.

Un estudio cuenta para un ingrediente si lo evalúa o si llega a una conclusión favorable sobre él. No cuenta si el ingrediente solo aparece en una lista, si es la crema de comparación, si el resultado le es desfavorable o si los autores no ven un beneficio claro. Tampoco cuentan los peelings de consulta (salicílico, AHA) ni los retinoides de receta para el acné. Las fórmulas combinadas cuentan, con una nota que lo diga. Las correcciones no se pierden al repetir una búsqueda y no cambian las reglas que respalda el estudio.

## Opiniones de clientes (`python -m opiniones`)

Fragmentos cortos de reseñas reales de Sephora EE. UU., traducidos, del conjunto [Sephora Products and Skincare Reviews](https://www.kaggle.com/datasets/nadyinky/sephora-products-and-skincare-reviews) (Nady Inky, Kaggle, CC BY 4.0). No son evidencia científica: la app los muestra aparte y no cambian ninguna regla (ver `docs/decisiones.md`).

1. Descarga de Kaggle `product_info.csv` y los `reviews_*.csv` y ponlos en `datos-externos/sephora/` (fuera de git: pesan mucho y no son nuestros).
2. Edita a mano `datos/opiniones-elegidas.json`: producto de la app, id de Sephora, ingrediente que comparten (`null` si es el mismo producto), fragmento literal en inglés y su traducción.
3. `.venv/Scripts/python -m opiniones preparar`: comprueba cada fragmento con las reseñas y genera `datos/opiniones.json`. Si algo no coincide, no guarda nada.
4. `.venv/Scripts/python -m opiniones exportar`: genera `apps/api/src/datos/opiniones.ts`. `--comprobar` solo verifica que está al día.
5. Commit de los dos JSON y de `apps/api/src/datos/opiniones.ts`.

Para enlazar un producto del catálogo con Sephora, añade a `datos/opiniones-catalogo.json` su id de la app y los ids de Sephora (`P…`, de `product_info.csv`) del mismo producto, incluido el tamaño «Mini» si lo hay.

### Qué se guarda y qué no

- En git (`datos/evidencia.json`): metadatos de PubMed (título, primer autor, revista, año, DOI, tipos), la clasificación y tu revisión con su nota.
- Fuera de git (`.cache/`): las respuestas de PubMed, incluidos los resúmenes, que pueden tener copyright.
- Europe PMC solo sirve para encontrar artículos (`fuente = "europepmc"` en `consultas.toml`); sus datos se leen siempre de PubMed.
- Un resultado en contra se apunta en el campo `limite` de `evidencia.json` (ingredientes y una frase clara): la app lo enseña y no cuenta como respaldo.
- A PubMed solo se envía `tool=skincare-app`: ningún correo ni dato personal. Como mucho 2 peticiones por segundo.
