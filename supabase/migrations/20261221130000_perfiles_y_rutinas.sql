-- Fase 2 · Migración 2: perfiles y rutinas guardadas de cada usuario.
--
-- Cómo aplicarla: panel de Supabase → SQL Editor → New query → pegar este
-- archivo entero → Run. Se puede ejecutar más de una vez sin romper nada.
--
-- Seguridad (RLS): cada usuario solo puede ver y modificar SUS filas. Quien no
-- ha iniciado sesión no puede leer ni escribir nada de estas tablas. El perfil
-- incluye datos de salud (embarazo, medicación), por eso no hay ninguna
-- política que deje leer los datos de otra persona.

-- Último perfil (respuestas del cuestionario) de cada usuario.
create table if not exists public.perfiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  perfil jsonb not null check (jsonb_typeof(perfil) = 'object'),
  actualizado timestamptz not null default now()
);

comment on table public.perfiles is 'Respuestas del cuestionario de cada usuario (una fila por usuario).';

-- Rutinas que el usuario ha guardado, con los productos que eligió.
create table if not exists public.rutinas_guardadas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nombre text not null default 'Mi rutina' check (char_length(nombre) between 1 and 100),
  -- Copia del perfil con el que se generó la rutina.
  perfil jsonb not null check (jsonb_typeof(perfil) = 'object'),
  -- Lista de pasos con el producto elegido: [{ "paso": "...", "productoId": "..." }].
  productos jsonb not null check (jsonb_typeof(productos) = 'array'),
  total_euros numeric(8, 2) not null check (total_euros >= 0),
  creada timestamptz not null default now()
);

create index if not exists rutinas_guardadas_usuario on public.rutinas_guardadas (usuario_id, creada desc);

comment on table public.rutinas_guardadas is 'Rutinas guardadas por cada usuario.';

-- Seguridad por filas
alter table public.perfiles enable row level security;
alter table public.rutinas_guardadas enable row level security;

drop policy if exists "Cada usuario ve su perfil" on public.perfiles;
create policy "Cada usuario ve su perfil" on public.perfiles
  for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Cada usuario crea su perfil" on public.perfiles;
create policy "Cada usuario crea su perfil" on public.perfiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Cada usuario cambia su perfil" on public.perfiles;
create policy "Cada usuario cambia su perfil" on public.perfiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "Cada usuario borra su perfil" on public.perfiles;
create policy "Cada usuario borra su perfil" on public.perfiles
  for delete to authenticated using ((select auth.uid()) = id);

drop policy if exists "Cada usuario ve sus rutinas" on public.rutinas_guardadas;
create policy "Cada usuario ve sus rutinas" on public.rutinas_guardadas
  for select to authenticated using ((select auth.uid()) = usuario_id);

drop policy if exists "Cada usuario guarda sus rutinas" on public.rutinas_guardadas;
create policy "Cada usuario guarda sus rutinas" on public.rutinas_guardadas
  for insert to authenticated with check ((select auth.uid()) = usuario_id);

drop policy if exists "Cada usuario cambia sus rutinas" on public.rutinas_guardadas;
create policy "Cada usuario cambia sus rutinas" on public.rutinas_guardadas
  for update to authenticated using ((select auth.uid()) = usuario_id) with check ((select auth.uid()) = usuario_id);

drop policy if exists "Cada usuario borra sus rutinas" on public.rutinas_guardadas;
create policy "Cada usuario borra sus rutinas" on public.rutinas_guardadas
  for delete to authenticated using ((select auth.uid()) = usuario_id);

-- Permisos de la API: nada para quien no ha iniciado sesión.
revoke all on public.perfiles, public.rutinas_guardadas from anon, authenticated;
grant select, insert, update, delete on public.perfiles, public.rutinas_guardadas to authenticated;
