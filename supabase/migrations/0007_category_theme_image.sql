-- Foto opsional (rasio 1:1) untuk kategori menu dan tema mingguan
alter table public.playground_categories add column if not exists image_url text;
alter table public.playground_themes add column if not exists image_url text;
