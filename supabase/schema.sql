-- Josefina: esquema de datos para Supabase
-- Corré esto en el SQL Editor de tu proyecto de Supabase.

create table if not exists public.josefina_data (
  user_id uuid references auth.users on delete cascade not null,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.josefina_data enable row level security;

create policy "Cada usuario ve solo sus datos"
  on public.josefina_data for select
  using (auth.uid() = user_id);

create policy "Cada usuario inserta solo sus datos"
  on public.josefina_data for insert
  with check (auth.uid() = user_id);

create policy "Cada usuario actualiza solo sus datos"
  on public.josefina_data for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Cada usuario borra solo sus datos"
  on public.josefina_data for delete
  using (auth.uid() = user_id);
