-- Arsip tema khusus Premium + uji coba Premium 7 hari untuk akun baru.

-- Tema yang sedang tayang = tema terbit paling baru.
create or replace function public.current_theme_slug() returns text
language sql stable security definer set search_path = '' as $$
  select slug from public.playground_themes
  where publish_at <= now()
  order by publish_at desc
  limit 1;
$$;
revoke execute on function public.current_theme_slug() from public, anon;
grant execute on function public.current_theme_slug() to authenticated;

-- Konten bertema lama (bukan tema pekan ini) hanya untuk Premium.
drop policy if exists "activities readable" on public.playground_activities;
create policy "activities readable" on public.playground_activities for select to authenticated
  using (
    (select public.is_admin())
    or (
      publish_at <= now()
      and (
        (select public.has_premium())
        or (not is_premium and (theme_slug is null or theme_slug = (select public.current_theme_slug())))
      )
    )
  );

-- Kartu menyertakan penanda arsip agar aplikasi bisa menampilkan gembok.
drop function if exists public.list_activity_cards();
create function public.list_activity_cards()
returns table (
  id uuid, title text, category text, subcategory_id uuid, theme_slug text, age_group text,
  thumbnail_url text, is_premium boolean, publish_at timestamptz, archived boolean
)
language sql stable security definer set search_path = '' as $$
  with cur as (select public.current_theme_slug() as slug)
  select a.id, a.title, a.category, a.subcategory_id, a.theme_slug, a.age_group,
         a.thumbnail_url, a.is_premium, a.publish_at,
         (a.theme_slug is not null and a.theme_slug is distinct from cur.slug) as archived
  from public.playground_activities a, cur
  where a.publish_at <= now() and auth.uid() is not null
  order by a.publish_at desc;
$$;
revoke execute on function public.list_activity_cards() from public, anon;
grant execute on function public.list_activity_cards() to authenticated;

-- Akun baru langsung mendapat Premium 7 hari (insert, jadi tidak melewati guard update).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, avatar_url, plan, premium_until)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url',
    'premium',
    now() + interval '7 days'
  )
  on conflict (id) do nothing;
  return new;
end $$;
