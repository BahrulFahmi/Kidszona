-- Gratis = 1 konten pilihan admin per kategori setiap pekan.
-- Pilihan lama (1 per pekan) dipertahankan: kategorinya diambil dari kontennya.

drop policy if exists "activities readable" on public.playground_activities;
drop function if exists public.list_activity_cards();
drop function if exists public.current_free_activity();

alter table public.free_picks add column if not exists category text;
update public.free_picks f set category = a.category
  from public.playground_activities a where a.id = f.activity_id and f.category is null;
alter table public.free_picks alter column category set not null;
alter table public.free_picks drop constraint if exists free_picks_pkey;
alter table public.free_picks add primary key (week_start, category);
alter table public.free_picks drop constraint if exists free_picks_category_fkey;
alter table public.free_picks add constraint free_picks_category_fkey
  foreign key (category) references public.playground_categories(slug) on update cascade on delete cascade;
create index if not exists free_picks_activity_idx on public.free_picks (activity_id);

create or replace function public.is_free_this_week(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.free_picks
    where week_start = public.current_week_start() and activity_id = p_id
  );
$$;
revoke execute on function public.is_free_this_week(uuid) from public, anon;
grant execute on function public.is_free_this_week(uuid) to authenticated;

create policy "activities readable" on public.playground_activities for select to authenticated
  using (
    (select public.is_admin())
    or (
      publish_at <= now()
      and (
        (select public.has_premium())
        or always_free
        or public.is_free_this_week(id)
      )
    )
  );

create function public.list_activity_cards()
returns table (
  id uuid, title text, category text, subcategory_id uuid, theme_slug text, age_group text,
  thumbnail_url text, is_premium boolean, publish_at timestamptz, archived boolean, reference_url text,
  always_free boolean, free_week boolean
)
language sql stable security definer set search_path = '' as $$
  with cur as (select public.current_theme_slug() as slug, public.current_week_start() as wk)
  select a.id, a.title, a.category, a.subcategory_id, a.theme_slug, a.age_group,
         a.thumbnail_url, a.is_premium, a.publish_at,
         (a.theme_slug is not null and a.theme_slug is distinct from cur.slug) as archived,
         nullif(a.config->>'reference_url', '') as reference_url,
         a.always_free,
         exists (select 1 from public.free_picks f where f.week_start = cur.wk and f.activity_id = a.id) as free_week
  from public.playground_activities a, cur
  where a.publish_at <= now() and auth.uid() is not null
  order by a.publish_at desc;
$$;
revoke execute on function public.list_activity_cards() from public, anon;
grant execute on function public.list_activity_cards() to authenticated;
