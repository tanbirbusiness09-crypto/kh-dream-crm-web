-- ============================================================
-- KH DREAM CRM — server-side access control + portal secret vault
-- Run order: safe to run BEFORE deploying the new frontend.
-- (Member policy on crm_collections is dropped only at the end,
--  after the new frontend that uses these RPCs is live.)
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- helpers ----------
create or replace function public.crm_member_role(p_owner uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null then null
    when auth.uid() = p_owner then 'ADMIN'
    else (
      select m.role
      from public.workspace_members m
      where m.owner_id = p_owner
        and lower(m.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        and m.status = 'Active'
      limit 1
    )
  end;
$$;

create or replace function public.crm_staff_name(p_owner uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select e ->> 'fullName'
  from jsonb_array_elements(
    coalesce(
      (select payload from public.crm_collections where owner_id = p_owner and collection_key = 'staff'),
      '[]'::jsonb
    )
  ) e
  where lower(coalesce(e ->> 'email', '')) = lower(coalesce(auth.jwt() ->> 'email', ''))
  limit 1;
$$;

-- ---------- read: staff only see assigned clients / tasks ----------
create or replace function public.crm_collection_read(p_owner uuid, p_key text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_role text := public.crm_member_role(p_owner);
  v_payload jsonb;
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_name text;
begin
  if v_role is null then
    raise exception 'not authorized';
  end if;

  select payload into v_payload
  from public.crm_collections
  where owner_id = p_owner and collection_key = p_key;

  if v_payload is null then
    return null;
  end if;

  if v_role = 'STAFF' and p_key = 'clients' then
    return coalesce((
      select jsonb_agg(e)
      from jsonb_array_elements(v_payload) e
      where lower(coalesce(e ->> 'accountManager', '')) = v_email
    ), '[]'::jsonb);
  end if;

  if v_role = 'STAFF' and p_key = 'tasks' then
    v_name := lower(coalesce(public.crm_staff_name(p_owner), ''));
    return coalesce((
      select jsonb_agg(e)
      from jsonb_array_elements(v_payload) e
      where lower(coalesce(e ->> 'assignee', '')) = v_email
         or (v_name <> '' and lower(coalesce(e ->> 'assignee', '')) = v_name)
    ), '[]'::jsonb);
  end if;

  return v_payload;
end;
$$;

-- ---------- write: staff merge only their own records ----------
create or replace function public.crm_collection_write(p_owner uuid, p_key text, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := public.crm_member_role(p_owner);
  v_existing jsonb;
  v_merged jsonb;
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_name text;
begin
  if v_role is null then
    raise exception 'not authorized';
  end if;

  if v_role in ('ADMIN', 'MANAGER') then
    insert into public.crm_collections (owner_id, collection_key, payload, updated_at)
    values (p_owner, p_key, coalesce(p_payload, '[]'::jsonb), now())
    on conflict (owner_id, collection_key)
    do update set payload = excluded.payload, updated_at = now();
    return;
  end if;

  -- STAFF: only clients/tasks are ownership-scoped; other keys pass through.
  if p_key not in ('clients', 'tasks') then
    insert into public.crm_collections (owner_id, collection_key, payload, updated_at)
    values (p_owner, p_key, coalesce(p_payload, '[]'::jsonb), now())
    on conflict (owner_id, collection_key)
    do update set payload = excluded.payload, updated_at = now();
    return;
  end if;

  select payload into v_existing
  from public.crm_collections
  where owner_id = p_owner and collection_key = p_key;
  v_existing := coalesce(v_existing, '[]'::jsonb);

  if p_key = 'clients' then
    v_merged :=
      coalesce((
        select jsonb_agg(e)
        from jsonb_array_elements(v_existing) e
        where lower(coalesce(e ->> 'accountManager', '')) <> v_email
      ), '[]'::jsonb)
      ||
      coalesce((
        select jsonb_agg(e)
        from jsonb_array_elements(coalesce(p_payload, '[]'::jsonb)) e
        where lower(coalesce(e ->> 'accountManager', '')) = v_email
      ), '[]'::jsonb);
  else
    v_name := lower(coalesce(public.crm_staff_name(p_owner), ''));
    v_merged :=
      coalesce((
        select jsonb_agg(e)
        from jsonb_array_elements(v_existing) e
        where not (
          lower(coalesce(e ->> 'assignee', '')) = v_email
          or (v_name <> '' and lower(coalesce(e ->> 'assignee', '')) = v_name)
        )
      ), '[]'::jsonb)
      ||
      coalesce((
        select jsonb_agg(e)
        from jsonb_array_elements(coalesce(p_payload, '[]'::jsonb)) e
        where lower(coalesce(e ->> 'assignee', '')) = v_email
           or (v_name <> '' and lower(coalesce(e ->> 'assignee', '')) = v_name)
      ), '[]'::jsonb);
  end if;

  insert into public.crm_collections (owner_id, collection_key, payload, updated_at)
  values (p_owner, p_key, v_merged, now())
  on conflict (owner_id, collection_key)
  do update set payload = excluded.payload, updated_at = now();
end;
$$;

-- ---------- portal credential vault (encrypted at rest) ----------
create table if not exists public.client_portal_secrets (
  owner_id uuid not null references auth.users(id) on delete cascade,
  client_code text not null,
  portal_id text not null,
  ciphertext bytea not null,
  updated_by text,
  updated_at timestamptz not null default now(),
  primary key (owner_id, client_code, portal_id)
);

alter table public.client_portal_secrets enable row level security;
-- No policies on purpose: only the SECURITY DEFINER RPCs below can touch it.

create or replace function public.portal_access_ok(p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null and (
    auth.uid() = p_owner
    or exists (
      select 1
      from public.workspace_members m
      where m.owner_id = p_owner
        and lower(m.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        and m.status = 'Active'
        and (
          m.role in ('ADMIN', 'MANAGER')
          or coalesce(m.permissions, '[]'::jsonb) ? 'Clients'
        )
    )
  );
$$;

create or replace function public.portal_secret_key()
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_key text;
begin
  select decrypted_secret into v_key
  from vault.decrypted_secrets
  where name = 'portal_secret_key'
  limit 1;
  if v_key is null then
    raise exception 'portal secret key is not configured';
  end if;
  return v_key;
end;
$$;

create or replace function public.portal_secret_set(
  p_owner uuid,
  p_client_code text,
  p_portal_id text,
  p_password text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.portal_access_ok(p_owner) then
    raise exception 'not authorized';
  end if;

  insert into public.client_portal_secrets
    (owner_id, client_code, portal_id, ciphertext, updated_by, updated_at)
  values
    (p_owner, p_client_code, p_portal_id,
     extensions.pgp_sym_encrypt(p_password, public.portal_secret_key()),
     auth.jwt() ->> 'email', now())
  on conflict (owner_id, client_code, portal_id)
  do update set
    ciphertext = excluded.ciphertext,
    updated_by = excluded.updated_by,
    updated_at = now();
end;
$$;

create or replace function public.portal_secret_get(
  p_owner uuid,
  p_client_code text,
  p_portal_id text
)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_cipher bytea;
begin
  if not public.portal_access_ok(p_owner) then
    raise exception 'not authorized';
  end if;

  select ciphertext into v_cipher
  from public.client_portal_secrets
  where owner_id = p_owner
    and client_code = p_client_code
    and portal_id = p_portal_id;

  if v_cipher is null then
    return null;
  end if;

  return extensions.pgp_sym_decrypt(v_cipher, public.portal_secret_key());
end;
$$;

create or replace function public.portal_secret_delete(
  p_owner uuid,
  p_client_code text,
  p_portal_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.portal_access_ok(p_owner) then
    raise exception 'not authorized';
  end if;

  delete from public.client_portal_secrets
  where owner_id = p_owner
    and client_code = p_client_code
    and portal_id = p_portal_id;
end;
$$;

-- ---------- vault key (created once, random) ----------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'portal_secret_key') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'base64'),
      'portal_secret_key',
      'AES key used by KH Dream CRM to encrypt client portal credentials'
    );
  end if;
end;
$$;

-- ---------- grants ----------
revoke all on function public.crm_collection_read(uuid, text) from public, anon;
revoke all on function public.crm_collection_write(uuid, text, jsonb) from public, anon;
revoke all on function public.portal_secret_set(uuid, text, text, text) from public, anon;
revoke all on function public.portal_secret_get(uuid, text, text) from public, anon;
revoke all on function public.portal_secret_delete(uuid, text, text) from public, anon;

grant execute on function public.crm_collection_read(uuid, text) to authenticated;
grant execute on function public.crm_collection_write(uuid, text, jsonb) to authenticated;
grant execute on function public.portal_secret_set(uuid, text, text, text) to authenticated;
grant execute on function public.portal_secret_get(uuid, text, text) to authenticated;
grant execute on function public.portal_secret_delete(uuid, text, text) to authenticated;

-- ---------- STEP 2 (run only after new frontend is live) ----------
-- Members must go through the RPCs above; direct table access stays owner-only.
-- drop policy if exists "Active workspace members access shared collections" on public.crm_collections;
