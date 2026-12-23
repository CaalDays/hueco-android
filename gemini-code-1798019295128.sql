-- Tabla de estacionamientos disponibles
create table if not exists public.parking_spots (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  address text not null,
  price integer not null,
  unit text check (unit in ('hora', 'mes')) not null default 'hora',
  type text not null,
  available boolean not null default true,
  created_at timestamp with time zone default now()
);

-- Tabla de reservas / carrito confirmado
create table if not exists public.bookings (
  id uuid default gen_random_uuid() primary key,
  customer_name text not null,
  license_plate text not null,
  total_clp integer not null,
  items jsonb not null,
  status text not null default 'confirmed',
  created_at timestamp with time zone default now()
);

-- Habilitar seguridad por filas (RLS)
alter table public.parking_spots enable row level security;
alter table public.bookings enable row level security;

-- Lectura pública de estacionamientos
create policy "Lectura publica de estacionamientos"
  on public.parking_spots for select
  using (true);

-- Permitir crear reservas desde la app
create policy "Crear reservas publicas"
  on public.bookings for insert
  with check (true);