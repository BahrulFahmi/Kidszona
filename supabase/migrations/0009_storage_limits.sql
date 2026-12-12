-- Hemat storage: batasi ukuran & jenis file di bucket konten,
-- dan beri admin daftar file (untuk meteran + bersihkan file yatim).
update storage.buckets
set file_size_limit = 15728640, -- 15 MB per file
    allowed_mime_types = array['image/*', 'application/pdf', 'audio/*']
where id = 'content';

create or replace function public.admin_storage_objects()
returns table (name text, size bigint, mimetype text, created_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin.';
  end if;
  return query
    select o.name, coalesce((o.metadata->>'size')::bigint, 0), o.metadata->>'mimetype', o.created_at
    from storage.objects o
    where o.bucket_id = 'content'
    order by 2 desc;
end;
$$;

revoke all on function public.admin_storage_objects() from public, anon;
grant execute on function public.admin_storage_objects() to authenticated;
