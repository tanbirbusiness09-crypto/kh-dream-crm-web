-- KH Dream CRM — PostgreSQL Schema with Row-Level Security (RLS)
-- Run this SQL in your Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

-- 1. User Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  mobile text,
  role text not null default 'Admin',
  created_at timestamptz not null default now()
);

-- 2. CRM Workspace Store (normalized per-workspace/entity JSONB collections or relational tables)
create table if not exists public.crm_collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  collection_key text not null,
  payload jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  unique (owner_id, collection_key)
);

-- 3. Dedicated Relational Tables for Core Entities
create table if not exists public.clients (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  client_code text not null,
  company_name text not null,
  arabic_name text,
  contact_name text not null,
  client_type text not null default 'Main',
  cr_number text,
  misa_number text,
  mobile text,
  email text,
  status text not null default 'Active',
  avatar_url text,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  invoice_no text not null,
  client_id text not null,
  client_name text not null,
  issue_date text not null,
  due_date text not null,
  total numeric(12, 2) not null default 0,
  paid numeric(12, 2) not null default 0,
  status text not null default 'Unpaid',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.client_tasks (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  client_id text not null,
  platform text not null,
  assignee text not null,
  due_date text not null,
  priority text not null default 'Normal',
  status text not null default 'New',
  created_at timestamptz not null default now()
);

-- Enable Row-Level Security (RLS) on every table
alter table public.profiles enable row level security;
alter table public.crm_collections enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.client_tasks enable row level security;

-- Policies: Authenticated users can only access their own workspace records
create policy "Users manage own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own crm_collections" on public.crm_collections
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "Users manage own clients" on public.clients
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "Users manage own invoices" on public.invoices
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "Users manage own client_tasks" on public.client_tasks
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- 4. Shared Team Workspace Members & Role Permissions
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  member_email text not null,
  role text not null default 'STAFF',
  permissions jsonb not null default '["Tasks","Documents"]'::jsonb,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  unique (owner_id, member_email)
);

alter table public.workspace_members enable row level security;

create policy "Owners manage workspace members" on public.workspace_members
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "Members read own membership" on public.workspace_members
  for select using (lower(member_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create policy "Active workspace members access shared collections" on public.crm_collections
  for all using (
    exists (
      select 1 from public.workspace_members m
      where m.owner_id = crm_collections.owner_id
        and lower(m.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        and m.status = 'Active'
    )
  ) with check (
    exists (
      select 1 from public.workspace_members m
      where m.owner_id = crm_collections.owner_id
        and lower(m.member_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
        and m.status = 'Active'
    )
  );
