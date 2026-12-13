-- Status kegiatan per akun: Baru → Dikerjakan → Selesai.
-- "Selesai" sudah ada di earned; kolom started mencatat kegiatan yang sudah
-- dimainkan minimal beberapa detik (kunci = id kegiatan, nilai = waktu mulai, ms).
alter table public.star_progress add column if not exists started jsonb not null default '{}'::jsonb;

create or replace function public.mark_started(p_key text)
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
  if p_key is null or length(p_key) not between 1 and 200 then
    raise exception 'Kunci kegiatan tidak valid.';
  end if;

  insert into public.star_progress (user_id) values (uid) on conflict (user_id) do nothing;
  select * into r from public.star_progress where user_id = uid for update;

  -- Sudah tercatat, sudah selesai, atau daftar penuh: tidak berubah
  if r.started ? p_key or r.earned ? p_key or (select count(*) from jsonb_object_keys(r.started)) >= 5000 then
    return r;
  end if;

  update public.star_progress
  set started = started || jsonb_build_object(p_key, floor(extract(epoch from now()) * 1000)::bigint),
      updated_at = now()
  where user_id = uid
  returning * into r;
  return r;
end;
$$;

revoke all on function public.mark_started(text) from public, anon;
grant execute on function public.mark_started(text) to authenticated;

-- Atur ulang bintang juga mengosongkan status "Dikerjakan".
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
  set earned = '{}'::jsonb, started = '{}'::jsonb, bonus = 0, stars = 0, completed = 0, goal_base = 0, updated_at = now()
  where user_id = uid
  returning * into r;
  return r;
end;
$$;
