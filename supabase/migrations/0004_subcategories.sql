-- Sub kategori di dalam kategori menu (mis. Mewarnai → Kebun Binatang, Kendaraan, Buah)
create table if not exists public.playground_subcategories (
  id uuid primary key default gen_random_uuid(),
  category text not null references public.playground_categories(slug) on update cascade on delete cascade,
  name text not null,
  emoji text not null default '✨',
  sort_order int not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (category, name)
);
create index if not exists idx_subcategories_category on public.playground_subcategories (category, sort_order);

alter table public.playground_activities
  add column if not exists subcategory_id uuid references public.playground_subcategories(id) on delete set null;
create index if not exists idx_activities_subcategory on public.playground_activities (subcategory_id);

alter table public.playground_subcategories enable row level security;
drop policy if exists "subcategories readable" on public.playground_subcategories;
create policy "subcategories readable" on public.playground_subcategories for select to authenticated
  using (is_active or (select public.is_admin()));
drop policy if exists "subcategories admin insert" on public.playground_subcategories;
create policy "subcategories admin insert" on public.playground_subcategories for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "subcategories admin update" on public.playground_subcategories;
create policy "subcategories admin update" on public.playground_subcategories for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "subcategories admin delete" on public.playground_subcategories;
create policy "subcategories admin delete" on public.playground_subcategories for delete to authenticated using ((select public.is_admin()));

-- Kartu konten kini membawa sub kategori
drop function if exists public.list_activity_cards();
create function public.list_activity_cards()
returns table (
  id uuid, title text, category text, subcategory_id uuid, theme_slug text, age_group text,
  thumbnail_url text, is_premium boolean, publish_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select id, title, category, subcategory_id, theme_slug, age_group, thumbnail_url, is_premium, publish_at
  from playground_activities
  where publish_at <= now() and auth.uid() is not null
  order by publish_at desc;
$$;
revoke execute on function public.list_activity_cards() from public, anon;
grant execute on function public.list_activity_cards() to authenticated;

-- Contoh awal
insert into public.playground_subcategories (category, name, emoji, sort_order) values
  ('mewarnai', 'Kebun Binatang', '🦁', 10),
  ('mewarnai', 'Hewan Laut', '🐠', 20),
  ('mewarnai', 'Kendaraan', '🚗', 30),
  ('menulis', 'Huruf', '🔤', 10),
  ('menulis', 'Angka', '🔢', 20),
  ('menulis', 'Kata', '📝', 30)
on conflict do nothing;
