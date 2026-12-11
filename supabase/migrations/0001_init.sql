-- Dunia Main & Kreasi — skema dasar
-- Profil & peran, kategori dinamis, tema mingguan, aktivitas, storage, RLS.

-- ───────────────────────── Profil pengguna ─────────────────────────
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  role text not null default 'parent' check (role in ('parent', 'admin')),
  plan text not null default 'free' check (plan in ('free', 'premium')),
  premium_until timestamptz,
  created_at timestamptz not null default now()
);

-- Buat profil otomatis saat akun baru (email maupun Google) terdaftar
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function has_premium() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid()
      and (role = 'admin' or (plan = 'premium' and (premium_until is null or premium_until > now())))
  );
$$;

-- Pengguna biasa tidak boleh menaikkan peran/paket sendiri
create or replace function guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() null = SQL Editor / service role: diizinkan
  if auth.uid() is not null and not is_admin() and (
    new.role is distinct from old.role or
    new.plan is distinct from old.plan or
    new.premium_until is distinct from old.premium_until
  ) then
    raise exception 'Hanya admin yang dapat mengubah peran atau paket';
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard on profiles;
create trigger profiles_guard before update on profiles
  for each row execute function guard_profile_update();

alter table profiles enable row level security;
drop policy if exists "read own profile" on profiles;
create policy "read own profile" on profiles for select to authenticated
  using (id = auth.uid() or is_admin());
drop policy if exists "update own profile" on profiles;
create policy "update own profile" on profiles for update to authenticated
  using (id = auth.uid() or is_admin());

-- ───────────────────────── Kategori (menu sidebar) ─────────────────────────
create table if not exists playground_categories (
  slug text primary key,                       -- 'menggambar', 'mewarnai', 'menulis', ...
  name text not null,
  icon text not null default 'Sparkles',       -- nama ikon lucide
  engine text not null check (engine in ('drawing', 'coloring', 'writing', 'memory', 'puzzle')),
  color text not null default '#FF8A3D',
  sort_order int not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Tema mingguan ─────────────────────────
create table if not exists playground_themes (
  slug text primary key,                       -- 'pekan-01-dinosaurus'
  title text not null,
  tagline text,
  emoji text not null default '⭐',
  color text not null default '#FF8A3D',
  publish_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Aktivitas / konten ─────────────────────────
create table if not exists playground_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null references playground_categories(slug) on update cascade,
  theme_slug text references playground_themes(slug) on update cascade on delete set null,
  age_group text not null default 'all' check (age_group in ('3-5', '6-9', 'all')),
  thumbnail_url text not null,
  printable_pdf_url text,
  config jsonb not null default '{}'::jsonb,
  is_premium boolean not null default false,
  publish_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_activities_publish_at on playground_activities (publish_at desc, category);
create index if not exists idx_themes_publish_at on playground_themes (publish_at desc);

-- ───────────────────────── RLS konten ─────────────────────────
alter table playground_categories enable row level security;
alter table playground_themes enable row level security;
alter table playground_activities enable row level security;

drop policy if exists "categories readable" on playground_categories;
create policy "categories readable" on playground_categories for select
  using (is_active or is_admin());
drop policy if exists "categories admin write" on playground_categories;
create policy "categories admin write" on playground_categories for all to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists "themes readable" on playground_themes;
create policy "themes readable" on playground_themes for select
  using (publish_at <= now() or is_admin());
drop policy if exists "themes admin write" on playground_themes;
create policy "themes admin write" on playground_themes for all to authenticated
  using (is_admin()) with check (is_admin());

-- Isi lengkap (config) hanya untuk konten yang sudah tayang, dan konten premium
-- hanya untuk pelanggan premium. Kartu terkunci dibaca lewat list_activity_cards().
drop policy if exists "activities readable" on playground_activities;
create policy "activities readable" on playground_activities for select to authenticated
  using (is_admin() or (publish_at <= now() and (not is_premium or has_premium())));
drop policy if exists "activities admin write" on playground_activities;
create policy "activities admin write" on playground_activities for all to authenticated
  using (is_admin()) with check (is_admin());

-- Daftar kartu (tanpa config) untuk semua konten yang sudah tayang, termasuk premium terkunci
create or replace function list_activity_cards()
returns table (
  id uuid, title text, category text, theme_slug text, age_group text,
  thumbnail_url text, is_premium boolean, publish_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select id, title, category, theme_slug, age_group, thumbnail_url, is_premium, publish_at
  from playground_activities
  where publish_at <= now() and auth.uid() is not null
  order by publish_at desc;
$$;

-- ───────────────────────── Storage aset konten ─────────────────────────
insert into storage.buckets (id, name, public)
values ('content', 'content', true)
on conflict (id) do nothing;

-- Bucket publik: file dibaca lewat URL publik tanpa policy SELECT,
-- sehingga daftar isi bucket tidak bisa dijelajahi orang lain.
drop policy if exists "content public read" on storage.objects;
drop policy if exists "content admin read" on storage.objects;
create policy "content admin read" on storage.objects for select to authenticated
  using (bucket_id = 'content' and is_admin());
drop policy if exists "content admin insert" on storage.objects;
create policy "content admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'content' and is_admin());
drop policy if exists "content admin update" on storage.objects;
create policy "content admin update" on storage.objects for update to authenticated
  using (bucket_id = 'content' and is_admin());
drop policy if exists "content admin delete" on storage.objects;
create policy "content admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'content' and is_admin());

-- Jadikan akun pertama admin (jalankan manual, ganti email):
-- update profiles set role = 'admin' where email = 'anda@contoh.com';
