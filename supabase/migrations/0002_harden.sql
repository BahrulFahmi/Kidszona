-- Pengerasan keamanan & performa RLS (sesuai Supabase advisor).

-- Fungsi trigger tidak boleh dipanggil lewat API
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;

-- Helper RLS & RPC kartu hanya untuk pengguna yang login
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.has_premium() from public, anon;
revoke execute on function public.list_activity_cards() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.has_premium() to authenticated;
grant execute on function public.list_activity_cards() to authenticated;

-- Profil: auth.uid() dievaluasi sekali per kueri
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- Konten: satu policy SELECT per tabel, tulis khusus admin per aksi
drop policy if exists "categories readable" on public.playground_categories;
drop policy if exists "categories admin write" on public.playground_categories;
create policy "categories readable" on public.playground_categories for select to authenticated
  using (is_active or (select public.is_admin()));
create policy "categories admin insert" on public.playground_categories for insert to authenticated with check ((select public.is_admin()));
create policy "categories admin update" on public.playground_categories for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "categories admin delete" on public.playground_categories for delete to authenticated using ((select public.is_admin()));

drop policy if exists "themes readable" on public.playground_themes;
drop policy if exists "themes admin write" on public.playground_themes;
create policy "themes readable" on public.playground_themes for select to authenticated
  using (publish_at <= now() or (select public.is_admin()));
create policy "themes admin insert" on public.playground_themes for insert to authenticated with check ((select public.is_admin()));
create policy "themes admin update" on public.playground_themes for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "themes admin delete" on public.playground_themes for delete to authenticated using ((select public.is_admin()));

drop policy if exists "activities readable" on public.playground_activities;
drop policy if exists "activities admin write" on public.playground_activities;
create policy "activities readable" on public.playground_activities for select to authenticated
  using ((select public.is_admin()) or (publish_at <= now() and (not is_premium or (select public.has_premium()))));
create policy "activities admin insert" on public.playground_activities for insert to authenticated with check ((select public.is_admin()));
create policy "activities admin update" on public.playground_activities for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "activities admin delete" on public.playground_activities for delete to authenticated using ((select public.is_admin()));
