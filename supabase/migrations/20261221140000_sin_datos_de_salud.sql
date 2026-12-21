-- Fase 2 · Migración 3: los datos de salud no se guardan en el servidor.
--
-- Decisión del proyecto (2026-12-21): embarazo/lactancia y tratamiento con
-- isotretinoína son datos de salud (RGPD, art. 9) y se quedan solo en el
-- navegador del usuario. La app ya no los envía; esta migración es la segunda
-- barrera: borra los que hubiera y la base de datos rechaza cualquier fila que
-- los incluya, aunque un fallo del código intentara mandarlos.
--
-- Cómo aplicarla: panel de Supabase → SQL Editor → New query → pegar este
-- archivo entero → Run. Se puede ejecutar más de una vez sin romper nada.

-- 1. Borrar los datos de salud que ya estuvieran guardados.
update public.perfiles
  set perfil = perfil - 'embarazoOLactancia' - 'isotretinoinaOral'
  where perfil ?| array['embarazoOLactancia', 'isotretinoinaOral'];

update public.rutinas_guardadas
  set perfil = perfil - 'embarazoOLactancia' - 'isotretinoinaOral'
  where perfil ?| array['embarazoOLactancia', 'isotretinoinaOral'];

-- 2. Impedir que vuelvan a guardarse.
alter table public.perfiles drop constraint if exists perfiles_sin_datos_de_salud;
alter table public.perfiles add constraint perfiles_sin_datos_de_salud
  check (not (perfil ?| array['embarazoOLactancia', 'isotretinoinaOral']));

alter table public.rutinas_guardadas drop constraint if exists rutinas_sin_datos_de_salud;
alter table public.rutinas_guardadas add constraint rutinas_sin_datos_de_salud
  check (not (perfil ?| array['embarazoOLactancia', 'isotretinoinaOral']));

comment on table public.perfiles is
  'Respuestas del cuestionario de cada usuario (una fila por usuario), SIN datos de salud: embarazo e isotretinoína se quedan en el navegador.';
