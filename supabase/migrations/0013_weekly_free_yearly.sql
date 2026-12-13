-- Paket baru: Gratis = 1 konten pilihan admin per pekan (+ konten "selalu gratis"),
-- Premium bulanan / tahunan. Konten lain hanya untuk Premium.

-- Paket tahunan: siklus tagihan disimpan terpisah dari plan agar has_premium tetap sama.
alter table public.profiles
  add column if not exists billing text not null default 'monthly'
  check (billing in ('monthly', 'yearly'));

create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin() and (
    new.role is distinct from old.role or
    new.plan is distinct from old.plan or
    new.premium_until is distinct from old.premium_until or
    new.billing is distinct from old.billing
  ) then
    raise exception 'Hanya admin yang dapat mengubah peran atau paket';
  end if;
  return new;
end $$;

-- Konten yang selalu terbuka untuk akun Gratis (mis. Kanvas Bebas).
alter table public.playground_activities
  add column if not exists always_free boolean not null default false;
update public.playground_activities
  set always_free = true
  where category = 'menggambar' and title = 'Kanvas Bebas' and not (config ? 'template_url');

-- Pilihan konten gratis per pekan (Senin, WIB).
create table if not exists public.free_picks (
  week_start date primary key,
  activity_id uuid not null references public.playground_activities(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.free_picks enable row level security;
drop policy if exists "free picks readable" on public.free_picks;
create policy "free picks readable" on public.free_picks for select to authenticated using (true);
drop policy if exists "free picks admin" on public.free_picks;
create policy "free picks admin" on public.free_picks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create or replace function public.current_week_start() returns date
language sql stable set search_path = '' as $$
  select date_trunc('week', now() at time zone 'Asia/Jakarta')::date;
$$;

create or replace function public.current_free_activity() returns uuid
language sql stable security definer set search_path = '' as $$
  select activity_id from public.free_picks where week_start = public.current_week_start();
$$;
revoke execute on function public.current_free_activity() from public, anon;
grant execute on function public.current_free_activity() to authenticated;

drop policy if exists "activities readable" on public.playground_activities;
create policy "activities readable" on public.playground_activities for select to authenticated
  using (
    (select public.is_admin())
    or (
      publish_at <= now()
      and (
        (select public.has_premium())
        or always_free
        or id = (select public.current_free_activity())
      )
    )
  );

drop function if exists public.list_activity_cards();
create function public.list_activity_cards()
returns table (
  id uuid, title text, category text, subcategory_id uuid, theme_slug text, age_group text,
  thumbnail_url text, is_premium boolean, publish_at timestamptz, archived boolean, reference_url text,
  always_free boolean, free_week boolean
)
language sql stable security definer set search_path = '' as $$
  with cur as (select public.current_theme_slug() as slug, public.current_free_activity() as free_id)
  select a.id, a.title, a.category, a.subcategory_id, a.theme_slug, a.age_group,
         a.thumbnail_url, a.is_premium, a.publish_at,
         (a.theme_slug is not null and a.theme_slug is distinct from cur.slug) as archived,
         nullif(a.config->>'reference_url', '') as reference_url,
         a.always_free,
         coalesce(a.id = cur.free_id, false) as free_week
  from public.playground_activities a, cur
  where a.publish_at <= now() and auth.uid() is not null
  order by a.publish_at desc;
$$;
revoke execute on function public.list_activity_cards() from public, anon;
grant execute on function public.list_activity_cards() to authenticated;
