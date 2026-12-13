-- Kartu mewarnai memakai gambar contoh berwarna sebagai sampul sebelum dikerjakan.
drop function if exists public.list_activity_cards();
create function public.list_activity_cards()
returns table (
  id uuid, title text, category text, subcategory_id uuid, theme_slug text, age_group text,
  thumbnail_url text, is_premium boolean, publish_at timestamptz, archived boolean, reference_url text
)
language sql stable security definer set search_path = '' as $$
  with cur as (select public.current_theme_slug() as slug)
  select a.id, a.title, a.category, a.subcategory_id, a.theme_slug, a.age_group,
         a.thumbnail_url, a.is_premium, a.publish_at,
         (a.theme_slug is not null and a.theme_slug is distinct from cur.slug) as archived,
         nullif(a.config->>'reference_url', '') as reference_url
  from public.playground_activities a, cur
  where a.publish_at <= now() and auth.uid() is not null
  order by a.publish_at desc;
$$;
revoke execute on function public.list_activity_cards() from public, anon;
grant execute on function public.list_activity_cards() to authenticated;
