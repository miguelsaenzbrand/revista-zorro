-- ZORRO · reparar
-- Completa lo que haya faltado del esquema. Se puede correr las veces que haga falta:
-- no borra nada de lo que ya hay.

-- Tablas (si ya existen, no las toca)
create table if not exists public.perfiles (
  id      uuid primary key references auth.users on delete cascade,
  usuario text unique not null,
  nombre  text not null,
  color   text not null default '#00C853',
  creado  timestamptz not null default now()
);

create table if not exists public.disparadores (
  id     bigint generated always as identity primary key,
  texto  text not null,
  tipo   text not null default 'libre'
         check (tipo in ('escribir', 'foto', 'dibujo', 'collage', 'libre')),
  autor  uuid references public.perfiles (id) on delete set null default auth.uid(),
  creado timestamptz not null default now()
);

create table if not exists public.piezas (
  id          uuid primary key default gen_random_uuid(),
  autor       uuid not null references public.perfiles (id) on delete cascade default auth.uid(),
  disparador  bigint references public.disparadores (id) on delete set null,
  tipo        text not null check (tipo in ('texto', 'foto', 'dibujo', 'collage')),
  titulo      text,
  texto       text,
  imagen      text,
  credito     jsonb,
  publica     boolean not null default false,
  creado      timestamptz not null default now()
);
create index if not exists piezas_creado on public.piezas (creado desc);
alter table public.piezas add column if not exists escena jsonb;

-- Perfil automático para cada usuario nuevo
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
declare u text := lower(split_part(new.email, '@', 1));
begin
  insert into public.perfiles (id, usuario, nombre)
  values (new.id, u, initcap(u))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- Que el sitio pueda leer y escribir las tablas
grant usage on schema public to anon, authenticated;
grant select on public.perfiles, public.disparadores, public.piezas to anon, authenticated;
grant insert, update, delete on public.piezas, public.disparadores to authenticated;
grant update on public.perfiles to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Permisos fila por fila
alter table public.perfiles     enable row level security;
alter table public.disparadores enable row level security;
alter table public.piezas       enable row level security;

drop policy if exists "perfiles visibles" on public.perfiles;
create policy "perfiles visibles" on public.perfiles
  for select to anon, authenticated using (true);
drop policy if exists "cada uno edita su perfil" on public.perfiles;
create policy "cada uno edita su perfil" on public.perfiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "disparadores para el grupo" on public.disparadores;
create policy "disparadores para el grupo" on public.disparadores
  for select to anon, authenticated using (true);
drop policy if exists "cualquiera del grupo propone" on public.disparadores;
create policy "cualquiera del grupo propone" on public.disparadores
  for insert to authenticated with check (autor = auth.uid());
drop policy if exists "borrar los propios disparadores" on public.disparadores;
create policy "borrar los propios disparadores" on public.disparadores
  for delete to authenticated using (autor = auth.uid());

drop policy if exists "el grupo ve todo" on public.piezas;
create policy "el grupo ve todo" on public.piezas
  for select to authenticated using (true);
drop policy if exists "afuera se ve lo publicado" on public.piezas;
create policy "afuera se ve lo publicado" on public.piezas
  for select to anon using (publica);
drop policy if exists "crear las propias" on public.piezas;
create policy "crear las propias" on public.piezas
  for insert to authenticated with check (autor = auth.uid());
drop policy if exists "editar las propias" on public.piezas;
create policy "editar las propias" on public.piezas
  for update to authenticated using (autor = auth.uid()) with check (autor = auth.uid());
drop policy if exists "borrar las propias" on public.piezas;
create policy "borrar las propias" on public.piezas
  for delete to authenticated using (autor = auth.uid());

-- Lugar para fotos y dibujos
insert into storage.buckets (id, name, public)
values ('piezas', 'piezas', true)
on conflict (id) do nothing;

drop policy if exists "subir a la carpeta propia" on storage.objects;
create policy "subir a la carpeta propia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'piezas' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "borrar de la carpeta propia" on storage.objects;
create policy "borrar de la carpeta propia" on storage.objects
  for delete to authenticated
  using (bucket_id = 'piezas' and (storage.foldername(name))[1] = auth.uid()::text);

-- Perfiles de los usuarios que ya existían, y sus colores
insert into public.perfiles (id, usuario, nombre)
select id, lower(split_part(email, '@', 1)), initcap(split_part(email, '@', 1))
from auth.users
on conflict (id) do nothing;

update public.perfiles set color = '#00C853' where usuario = 'miguel';
update public.perfiles set color = '#E91E8C', nombre = 'Jeremías' where usuario = 'jeremias';
update public.perfiles set color = '#00A8C6' where usuario = 'herminia';
update public.perfiles set color = '#FF6D00' where usuario = 'karina';
update public.perfiles set color = '#7C4DFF' where usuario = 'clara';

-- Primeros disparadores, solo si todavía no hay ninguno
insert into public.disparadores (texto, tipo, autor)
select t, k, null from (values
  ('Escribí sobre el último lugar donde te perdiste. Aunque haya sido a dos cuadras de tu casa.', 'escribir'),
  ('Una carta a alguien que vive del otro lado de la cordillera. No hace falta que exista.', 'escribir'),
  ('Contá un día entero en exactamente cien palabras.', 'escribir'),
  ('Describí el viento de hoy como si fuera una persona que llegó sin avisar.', 'escribir'),
  ('Hacé una lista de cosas que encontraste en un bolsillo, una mochila o una guantera.', 'escribir'),
  ('Escribí lo que diría un zorro si pudiera mirar tu casa desde afuera.', 'escribir'),
  ('El olor de una cocina que ya no existe.', 'escribir'),
  ('Un recuerdo que no estás seguro de si pasó.', 'escribir'),
  ('Sacá una foto de algo que mire hacia arriba.', 'foto'),
  ('Una sombra que no sea la tuya.', 'foto'),
  ('Algo rojo en un paisaje que no es rojo.', 'foto'),
  ('La vista desde donde estás ahora mismo. Sin acomodar nada.', 'foto'),
  ('Un objeto viejo que todavía funciona.', 'foto'),
  ('Dibujá tu casa de memoria, sin mirarla.', 'dibujo'),
  ('Dibujá un animal que no existe y que viva en la estepa.', 'dibujo'),
  ('El mapa de un lugar que conocés de memoria. Inventale los nombres.', 'dibujo'),
  ('Dibujá con la mano que no usás.', 'dibujo'),
  ('Una cara hecha solo con líneas rectas.', 'dibujo'),
  ('Collage: tres fotos de agua y una palabra.', 'collage'),
  ('Collage: un viaje que nunca hiciste.', 'collage'),
  ('Collage: el clima de tu semana.', 'collage'),
  ('Collage: un retrato sin ninguna cara.', 'collage'),
  ('Collage: un paisaje armado con cosas que no son paisaje.', 'collage'),
  ('Algo que empiece con Z.', 'libre'),
  ('Respondé a la última pieza que subió otro. Como quieras.', 'libre'),
  ('Lo que viste hoy y nadie más notó.', 'libre'),
  ('Un mensaje para el zorro.', 'libre'),
  ('Algo que esté a punto de cambiar.', 'libre')
) as d(t, k)
where not exists (select 1 from public.disparadores);

-- Resumen: tendría que decir 5 perfiles, 28 disparadores (o más) y 1 lugar para fotos
select
  (select count(*) from public.perfiles)     as perfiles,
  (select count(*) from public.disparadores) as disparadores,
  (select count(*) from storage.buckets where id = 'piezas') as lugar_fotos;
