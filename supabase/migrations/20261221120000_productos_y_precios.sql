-- Fase 2 · Migración 1: catálogo de productos y sus precios.
--
-- Cómo aplicarla: panel de Supabase → SQL Editor → New query → pegar este
-- archivo entero → Run. Se puede ejecutar más de una vez sin romper nada.
--
-- Seguridad (RLS): cualquiera, con sesión o sin ella, puede LEER el catálogo.
-- Nadie puede escribir desde la app: no hay políticas de insert/update/delete,
-- así que los cambios solo se hacen desde el panel (SQL Editor), que usa un
-- rol con permisos de administración.

create table if not exists public.productos (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  marca text not null check (marca <> ''),
  nombre text not null check (nombre <> ''),
  categoria text not null check (categoria in (
    'desmaquillante', 'limpiador', 'serum', 'tratamiento', 'exfoliante', 'hidratante', 'fotoprotector'
  )),
  descripcion text not null,
  tipos_piel text[] not null check (
    cardinality(tipos_piel) > 0
    and tipos_piel <@ array['seca', 'normal', 'mixta', 'grasa', 'sensible']
  ),
  ingredientes_clave text[] not null default '{}',
  sin_fragancia boolean not null,
  donde_comprar text[] not null check (
    cardinality(donde_comprar) > 0
    and donde_comprar <@ array['farmacia', 'supermercado', 'perfumeria', 'online']
  ),
  -- Foto (opcional): las cuatro columnas van juntas o ninguna.
  imagen_url text,
  imagen_fuente_url text,
  imagen_autoria text,
  imagen_licencia text,
  -- Dónde se comprobó la lista de ingredientes (INCI) y cuándo.
  fuente_ingredientes_url text not null,
  codigo_barras text not null unique,
  ingredientes_comprobados date not null,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  constraint imagen_completa check (
    (imagen_url is null) = (imagen_fuente_url is null)
    and (imagen_url is null) = (imagen_autoria is null)
    and (imagen_url is null) = (imagen_licencia is null)
  )
);

comment on table public.productos is 'Catálogo de productos que se venden en España. Fuente: Open Beauty Facts.';

-- Un producto puede tener varios precios a lo largo del tiempo: la app usa el más reciente.
create table if not exists public.precios (
  id bigint generated always as identity primary key,
  producto_id text not null references public.productos (id) on delete cascade,
  euros numeric(7, 2) not null check (euros > 0),
  -- "estimado" mientras no se haya comprobado en una tienda española.
  tipo text not null check (tipo in ('estimado', 'comprobado')),
  fecha date not null,
  -- Tienda o web donde se comprobó (opcional).
  fuente text,
  creado timestamptz not null default now(),
  unique (producto_id, fecha, tipo)
);

create index if not exists precios_producto_fecha on public.precios (producto_id, fecha desc);

comment on table public.precios is 'Historial de precios orientativos en euros.';

-- Seguridad por filas
alter table public.productos enable row level security;
alter table public.precios enable row level security;

drop policy if exists "Todos pueden leer los productos" on public.productos;
create policy "Todos pueden leer los productos" on public.productos
  for select to anon, authenticated using (true);

drop policy if exists "Todos pueden leer los precios" on public.precios;
create policy "Todos pueden leer los precios" on public.precios
  for select to anon, authenticated using (true);

-- Permisos de la API: solo lectura para la app.
revoke all on public.productos, public.precios from anon, authenticated;
grant select on public.productos, public.precios to anon, authenticated;
