-- ============================================================
-- KH DREAM CRM — private storage bucket for client documents
-- Safe to re-run. Creates the bucket + owner/member policies.
-- Path convention: {workspaceOwnerId}/{clientId}/{fileId}-{safeName}
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'client-files',
  'client-files',
  false,
  26214400,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'text/plain'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Owner (the workspace account) has full access to its own folder.
drop policy if exists "client-files owner read" on storage.objects;
create policy "client-files owner read"
on storage.objects for select to authenticated
using (bucket_id = 'client-files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "client-files owner write" on storage.objects;
create policy "client-files owner write"
on storage.objects for insert to authenticated
with check (bucket_id = 'client-files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "client-files owner update" on storage.objects;
create policy "client-files owner update"
on storage.objects for update to authenticated
using (bucket_id = 'client-files' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'client-files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "client-files owner delete" on storage.objects;
create policy "client-files owner delete"
on storage.objects for delete to authenticated
using (bucket_id = 'client-files' and (storage.foldername(name))[1] = auth.uid()::text);

-- Active workspace members can read/write inside their owner's folder.
drop policy if exists "client-files member read" on storage.objects;
create policy "client-files member read"
on storage.objects for select to authenticated
using (
  bucket_id = 'client-files'
  and exists (
    select 1 from public.workspace_members m
    where m.owner_id::text = (storage.foldername(name))[1]
      and lower(m.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and m.status = 'Active'
  )
);

drop policy if exists "client-files member write" on storage.objects;
create policy "client-files member write"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'client-files'
  and exists (
    select 1 from public.workspace_members m
    where m.owner_id::text = (storage.foldername(name))[1]
      and lower(m.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and m.status = 'Active'
  )
);

drop policy if exists "client-files member update" on storage.objects;
create policy "client-files member update"
on storage.objects for update to authenticated
using (
  bucket_id = 'client-files'
  and exists (
    select 1 from public.workspace_members m
    where m.owner_id::text = (storage.foldername(name))[1]
      and lower(m.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and m.status = 'Active'
  )
);

drop policy if exists "client-files member delete" on storage.objects;
create policy "client-files member delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'client-files'
  and exists (
    select 1 from public.workspace_members m
    where m.owner_id::text = (storage.foldername(name))[1]
      and lower(m.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and m.status = 'Active'
  )
);
