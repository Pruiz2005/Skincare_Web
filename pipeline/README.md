# Pipeline de evidencia (Fase 3)

Scripts en Python que buscan estudios en PubMed, los clasifican por tipo de estudio y los proponen para revisión. Solo los estudios aceptados llegan a la app. Las decisiones están en `docs/decisiones.md`.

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
