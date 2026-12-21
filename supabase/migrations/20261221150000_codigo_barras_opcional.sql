-- Ampliación del catálogo · Migración 4: el código de barras pasa a ser opcional.
--
-- Algunos productos toman sus ingredientes de la web oficial de la marca, que no
-- siempre muestra el código de barras (ver docs/decisiones.md). Sigue siendo
-- único cuando existe: Postgres permite varias filas con null en una columna unique.
--
-- Cómo aplicarla: panel de Supabase → SQL Editor → New query → pegar este
-- archivo entero → Run. Se puede ejecutar más de una vez sin romper nada.

alter table public.productos alter column codigo_barras drop not null;
