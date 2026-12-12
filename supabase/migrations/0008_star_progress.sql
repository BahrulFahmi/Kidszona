-- Bintang anak disimpan per akun orang tua.
-- Total bintang = jumlah bintang terbaik per kegiatan (+ bonus pindahan dari perangkat),
-- jadi mengulang kegiatan yang sama tidak menambah bintang.
-- Tabel hanya bisa dibaca pemiliknya; penulisan hanya lewat fungsi di bawah.
create table if not exists public.star_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  earned jsonb not null default '{}'::jsonb,
  bonus integer not null default 0,
  stars integer not null default 0,
  completed integer not null default 0,
  goal_target integer,
  goal_reward text,
  goal_base integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.star_progress enable row level security;

drop policy if exists "star_progress: baca milik sendiri" on public.star_progress;
create policy "star_progress: baca milik sendiri" on public.star_progress
  for select to authenticated using ((select auth.uid()) = user_id);

revoke insert, update, delete on public.star_progress from anon, authenticated;

-- Gabungkan bintang per kegiatan (ambil yang terbesar, 1–3 per kegiatan).
-- p_legacy: bintang lama dari perangkat, hanya dipakai saat baris pertama kali dibuat.
create or replace function public.sync_stars(p_earned jsonb default '{}'::jsonb, p_legacy integer default 0)
returns public.star_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  merged jsonb;
  r public.star_progress;
begin
  if uid is null then
    raise exception 'Harus masuk terlebih dahulu.';
  end if;
  if p_earned is null or jsonb_typeof(p_earned) <> 'object' then
    p_earned := '{}'::jsonb;
  end if;

  insert into public.star_progress (user_id, bonus)
  values (uid, least(greatest(coalesce(p_legacy, 0), 0), 300))
  on conflict (user_id) do nothing;

  select * into r from public.star_progress where user_id = uid for update;

  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) into merged
  from (
    select k, max(v) as v
    from (
      select key as k, least(greatest((value)::numeric::int, 1), 3) as v
      from jsonb_each(r.earned)
      where jsonb_typeof(value) = 'number'
      union all
      select key, least(greatest((value)::numeric::int, 1), 3)
      from jsonb_each(p_earned)
      where jsonb_typeof(value) = 'number' and length(key) between 1 and 200
    ) s
    group by k
    limit 5000
  ) m;

  update public.star_progress
  set earned = merged,
      stars = bonus + (select coalesce(sum((value)::int), 0) from jsonb_each(merged)),
      completed = (select count(*) from jsonb_each(merged)),
      updated_at = now()
  where user_id = uid
  returning * into r;

  return r;
end;
$$;

-- Target hadiah dari orang tua: p_target bintang lagi dari sekarang. NULL = hapus target.
create or replace function public.set_star_goal(p_target integer, p_reward text)
returns public.star_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  r public.star_progress;
begin
  if uid is null then
    raise exception 'Harus masuk terlebih dahulu.';
  end if;
  if p_target is not null and (p_target < 1 or p_target > 1000) then
    raise exception 'Target bintang harus 1–1000.';
  end if;
  perform public.sync_stars('{}'::jsonb, 0);
  update public.star_progress
  set goal_target = p_target,
      goal_reward = case when p_target is null then null else left(nullif(trim(p_reward), ''), 80) end,
      goal_base = stars,
      updated_at = now()
  where user_id = uid
  returning * into r;
  return r;
end;
$$;

-- Atur ulang bintang (dari Panel Orang Tua).
create or replace function public.reset_stars()
returns public.star_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  r public.star_progress;
begin
  if uid is null then
    raise exception 'Harus masuk terlebih dahulu.';
  end if;
  perform public.sync_stars('{}'::jsonb, 0);
  update public.star_progress
  set earned = '{}'::jsonb, bonus = 0, stars = 0, completed = 0, goal_base = 0, updated_at = now()
  where user_id = uid
  returning * into r;
  return r;
end;
$$;

revoke all on function public.sync_stars(jsonb, integer) from public, anon;
revoke all on function public.set_star_goal(integer, text) from public, anon;
revoke all on function public.reset_stars() from public, anon;
grant execute on function public.sync_stars(jsonb, integer) to authenticated;
grant execute on function public.set_star_goal(integer, text) to authenticated;
grant execute on function public.reset_stars() to authenticated;
