-- ZORRO · espacio de juego
-- Pegar entero en Supabase → SQL Editor → Run. Se puede correr una sola vez.

-- ───────────────────────── Perfiles ─────────────────────────
-- Un perfil por cada usuario. Se crea solo cuando agregás un usuario en
-- Authentication → Users. El "usuario" es lo que va antes de la @ del email
-- (karina@revistazorro.ar → karina).
create table public.perfiles (
  id      uuid primary key references auth.users on delete cascade,
  usuario text unique not null,
  nombre  text not null,
  color   text not null default '#00C853',
  creado  timestamptz not null default now()
);

create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
declare u text := lower(split_part(new.email, '@', 1));
begin
  insert into public.perfiles (id, usuario, nombre)
  values (new.id, u, initcap(u))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- ───────────────────────── Disparadores ─────────────────────────
create table public.disparadores (
  id     bigint generated always as identity primary key,
  texto  text not null,
  tipo   text not null default 'libre'
         check (tipo in ('escribir', 'foto', 'dibujo', 'collage', 'libre')),
  autor  uuid references public.perfiles (id) on delete set null default auth.uid(),
  creado timestamptz not null default now()
);

-- ───────────────────────── Piezas ─────────────────────────
-- Todo lo que cada uno hace: un texto, una foto, un dibujo o un collage.
create table public.piezas (
  id          uuid primary key default gen_random_uuid(),
  autor       uuid not null references public.perfiles (id) on delete cascade default auth.uid(),
  disparador  bigint references public.disparadores (id) on delete set null,
  tipo        text not null check (tipo in ('texto', 'foto', 'dibujo', 'collage')),
  titulo      text,
  texto       text,
  imagen      text,   -- ruta en el almacenamiento, o URL de Unsplash
  credito     jsonb,  -- [{ "autor": "...", "url": "..." }] fotos de Unsplash usadas
  escena      jsonb,  -- partes de un dibujo o collage, para reabrirlo y seguir editando
  publica     boolean not null default false,
  creado      timestamptz not null default now()
);
create index piezas_creado on public.piezas (creado desc);

-- ───────────────────────── Permisos ─────────────────────────
alter table public.perfiles     enable row level security;
alter table public.disparadores enable row level security;
alter table public.piezas       enable row level security;

-- Los nombres se ven en la pantalla de ingreso y en la portada.
create policy "perfiles visibles" on public.perfiles
  for select to anon, authenticated using (true);
create policy "cada uno edita su perfil" on public.perfiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "disparadores para el grupo" on public.disparadores
  for select to anon, authenticated using (true);
create policy "cualquiera del grupo propone" on public.disparadores
  for insert to authenticated with check (autor = auth.uid());
create policy "borrar los propios disparadores" on public.disparadores
  for delete to authenticated using (autor = auth.uid());

-- Adentro, el grupo ve todo. Afuera, solo lo que cada uno eligió publicar.
create policy "el grupo ve todo" on public.piezas
  for select to authenticated using (true);
create policy "afuera se ve lo publicado" on public.piezas
  for select to anon using (publica);
create policy "crear las propias" on public.piezas
  for insert to authenticated with check (autor = auth.uid());
create policy "editar las propias" on public.piezas
  for update to authenticated using (autor = auth.uid()) with check (autor = auth.uid());
create policy "borrar las propias" on public.piezas
  for delete to authenticated using (autor = auth.uid());

-- ───────────────────────── Fotos y dibujos ─────────────────────────
-- Cada archivo va en una carpeta con el id de quien lo sube, con nombre al azar.
insert into storage.buckets (id, name, public)
values ('piezas', 'piezas', true)
on conflict (id) do nothing;

create policy "subir a la carpeta propia" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'piezas' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "borrar de la carpeta propia" on storage.objects
  for delete to authenticated
  using (bucket_id = 'piezas' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────────────────────── Primeros disparadores ─────────────────────────
insert into public.disparadores (texto, tipo, autor) values
  ('Escribí sobre el último lugar donde te perdiste. Aunque haya sido a dos cuadras de tu casa.', 'escribir', null),
  ('Una carta a alguien que vive del otro lado de la cordillera. No hace falta que exista.', 'escribir', null),
  ('Contá un día entero en exactamente cien palabras.', 'escribir', null),
  ('Describí el viento de hoy como si fuera una persona que llegó sin avisar.', 'escribir', null),
  ('Hacé una lista de cosas que encontraste en un bolsillo, una mochila o una guantera.', 'escribir', null),
  ('Escribí lo que diría un zorro si pudiera mirar tu casa desde afuera.', 'escribir', null),
  ('El olor de una cocina que ya no existe.', 'escribir', null),
  ('Un recuerdo que no estás seguro de si pasó.', 'escribir', null),
  ('Sacá una foto de algo que mire hacia arriba.', 'foto', null),
  ('Una sombra que no sea la tuya.', 'foto', null),
  ('Algo rojo en un paisaje que no es rojo.', 'foto', null),
  ('La vista desde donde estás ahora mismo. Sin acomodar nada.', 'foto', null),
  ('Un objeto viejo que todavía funciona.', 'foto', null),
  ('Dibujá tu casa de memoria, sin mirarla.', 'dibujo', null),
  ('Dibujá un animal que no existe y que viva en la estepa.', 'dibujo', null),
  ('El mapa de un lugar que conocés de memoria. Inventale los nombres.', 'dibujo', null),
  ('Dibujá con la mano que no usás.', 'dibujo', null),
  ('Una cara hecha solo con líneas rectas.', 'dibujo', null),
  ('Collage: tres fotos de agua y una palabra.', 'collage', null),
  ('Collage: un viaje que nunca hiciste.', 'collage', null),
  ('Collage: el clima de tu semana.', 'collage', null),
  ('Collage: un retrato sin ninguna cara.', 'collage', null),
  ('Collage: un paisaje armado con cosas que no son paisaje.', 'collage', null),
  ('Algo que empiece con Z.', 'libre', null),
  ('Respondé a la última pieza que subió otro. Como quieras.', 'libre', null),
  ('Lo que viste hoy y nadie más notó.', 'libre', null),
  ('Un mensaje para el zorro.', 'libre', null),
  ('Algo que esté a punto de cambiar.', 'libre', null);

-- ───────────────────────── Después de crear los usuarios ─────────────────────────
-- Cuando ya estén los cinco en Authentication → Users, corré esto aparte
-- para darle a cada uno su color:
--
-- update public.perfiles set color = '#00C853' where usuario = 'miguel';
-- update public.perfiles set color = '#E91E8C' where usuario = 'jeremias';
-- update public.perfiles set color = '#00A8C6' where usuario = 'herminia';
-- update public.perfiles set color = '#FF6D00' where usuario = 'karina';
-- update public.perfiles set color = '#7C4DFF' where usuario = 'clara';
