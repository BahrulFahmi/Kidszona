-- Undangan admin: email di tabel ini otomatis menjadi admin setelah emailnya
-- terverifikasi (klik tautan konfirmasi atau masuk dengan Google).
create table if not exists public.admin_invites (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.admin_invites enable row level security;
-- tanpa policy: tidak bisa dibaca/diubah lewat API, hanya SQL/service role

create or replace function public.apply_admin_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from admin_invites where lower(email) = lower(new.email)) then
    insert into profiles (id, email, full_name, avatar_url, role)
    values (
      new.id, new.email,
      coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
      new.raw_user_meta_data->>'avatar_url',
      'admin'
    )
    on conflict (id) do update set role = 'admin';
  end if;
  return new;
end $$;

revoke execute on function public.apply_admin_invite() from public, anon, authenticated;

drop trigger if exists on_auth_user_admin_invite on auth.users;
create trigger on_auth_user_admin_invite
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.apply_admin_invite();

-- Tambah admin: insert into public.admin_invites (email) values ('email@contoh.com');
