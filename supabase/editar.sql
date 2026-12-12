-- ZORRO · para poder editar dibujos y collages
-- Correr una vez en Supabase → SQL Editor. Agrega dónde guardar las partes del lienzo.
alter table public.piezas add column if not exists escena jsonb;
