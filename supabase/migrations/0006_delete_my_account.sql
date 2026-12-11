-- Hak hapus data (UU PDP): orang tua menghapus akunnya sendiri beserta profil.
-- profiles.id → auth.users ON DELETE CASCADE, jadi profil ikut terhapus.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Harus masuk terlebih dahulu.';
  end if;
  -- Jangan sampai aplikasi kehilangan admin terakhir
  if exists (select 1 from public.profiles where id = uid and role = 'admin')
     and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'Admin terakhir tidak dapat menghapus akunnya. Tetapkan admin lain terlebih dahulu.';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
