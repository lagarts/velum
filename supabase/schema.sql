-- =====================================================================
-- Velum · estructura de la base de datos (Supabase)
-- Pegalo completo en: Supabase > SQL Editor > New query > Run
-- Se puede ejecutar más de una vez sin romper nada.
-- =====================================================================

-- 1) Administradores (quiénes pueden editar la tienda)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 2) Configuración de la tienda (una sola fila, id = 1)
create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb,   -- nombre, whatsapp, datos de pago, link de pago
  pickup   jsonb not null default '{}'::jsonb,   -- retiro por el local
  zones    jsonb not null default '[]'::jsonb,   -- lugares de envío y costo
  updated_at timestamptz not null default now()
);

-- 3) Productos
create table if not exists public.products (
  id text primary key,
  cat text not null check (cat in ('collares','pulseras','anillos')),
  type text,
  chain text,
  name text not null,
  price integer not null default 0 check (price >= 0),
  off integer not null default 0 check (off between 0 and 90),
  description text not null default '',
  img text not null default '',
  try_img text,
  cut boolean not null default false,
  ar numeric,
  bail jsonb,
  sort integer not null default 0
);

-- 4) Pedidos
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_name text not null,
  phone text not null,
  address text,
  delivery text not null check (delivery in ('retiro','envio','coordinar')),
  zone text,
  shipping integer not null default 0,
  subtotal integer not null default 0,
  total integer not null default 0,
  notes text,
  items jsonb not null,
  status text not null default 'nuevo' check (status in ('nuevo','entregado'))
);

-- 5) Seguridad (RLS): todos leen productos y configuración; solo admins los modifican.
--    Cualquiera puede CREAR un pedido, pero solo los admins pueden verlos.
alter table public.admins         enable row level security;
alter table public.store_settings enable row level security;
alter table public.products       enable row level security;
alter table public.orders         enable row level security;

drop policy if exists "admins: ver el propio" on public.admins;
create policy "admins: ver el propio" on public.admins for select to authenticated using (user_id = auth.uid());

drop policy if exists "settings: leer todos" on public.store_settings;
create policy "settings: leer todos" on public.store_settings for select to anon, authenticated using (true);
drop policy if exists "settings: admin escribe" on public.store_settings;
create policy "settings: admin escribe" on public.store_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products: leer todos" on public.products;
create policy "products: leer todos" on public.products for select to anon, authenticated using (true);
drop policy if exists "products: admin escribe" on public.products;
create policy "products: admin escribe" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders: crear" on public.orders;
create policy "orders: crear" on public.orders for insert to anon, authenticated
  with check (
    char_length(customer_name) between 2 and 120
    and char_length(phone) between 6 and 40
    and total between 0 and 100000000
    and jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 100
    and status = 'nuevo'
  );
drop policy if exists "orders: admin ve" on public.orders;
create policy "orders: admin ve" on public.orders for select to authenticated using (public.is_admin());
drop policy if exists "orders: admin edita" on public.orders;
create policy "orders: admin edita" on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "orders: admin borra" on public.orders;
create policy "orders: admin borra" on public.orders for delete to authenticated using (public.is_admin());

-- 6) Fotos de productos (Storage): lectura pública, solo admins suben/borran
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "fotos: admin sube" on storage.objects;
create policy "fotos: admin sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "fotos: admin edita" on storage.objects;
create policy "fotos: admin edita" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "fotos: admin borra" on storage.objects;
create policy "fotos: admin borra" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
