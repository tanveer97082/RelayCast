-- ============================================================================
-- RelayCast — Supabase PostgreSQL Initial Schema & Row Level Security (Step 2)
-- Tables: public.profiles, public.connected_accounts, public.upload_logs
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Custom Enumerated Types
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.social_platform as enum (
    'youtube_shorts',
    'youtube_video',
    'instagram_reels',
    'facebook_reels',
    'x_twitter',
    'linkedin',
    'telegram',
    'snapchat_spotlight',
    'moj',
    'josh',
    'whatsapp_channels'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.connection_method as enum (
    'oauth_api',
    'bot_api',
    'webview_fallback',
    'share_intent'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.token_status as enum (
    'active',
    'expiring_soon',
    'expired',
    'disconnected',
    'revoked',
    'session_cookie'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.media_type as enum (
    'reel',
    'video',
    'image'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.upload_status as enum (
    'queued',
    'uploading',
    'published',
    'failed',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. Shared updated_at Trigger Function
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Table: public.profiles
-- Mirrors auth.users via automatic trigger on Google/Supabase Sign-In
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  email             text not null,
  full_name         text,
  avatar_url        text,
  default_hashtags  text[] not null default '{}',
  created_at        timestamptz not null default timezone('utc', now()),
  updated_at        timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically provision a profile row on new Supabase Auth user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do update
    set email      = excluded.email,
        full_name  = coalesce(excluded.full_name, public.profiles.full_name),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 4. Table: public.connected_accounts
-- Stores platform metadata & token expiry state; raw OAuth access/refresh
-- tokens stay encrypted on-device in Android Keystore (keystore_alias) or
-- inside Supabase Vault / Edge Functions (encrypted_token_ref).
-- ----------------------------------------------------------------------------
create table if not exists public.connected_accounts (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles (id) on delete cascade,
  platform            public.social_platform not null,
  platform_account_id text not null,
  account_handle      text not null,
  display_name        text,
  connection_method   public.connection_method not null default 'oauth_api',
  token_status        public.token_status not null default 'active',
  token_expires_at    timestamptz,
  granted_scopes      text[] not null default '{}',
  keystore_alias      text,
  encrypted_token_ref text,
  follower_count      bigint not null default 0 check (follower_count >= 0),
  last_synced_at      timestamptz,
  created_at          timestamptz not null default timezone('utc', now()),
  updated_at          timestamptz not null default timezone('utc', now()),

  constraint uq_connected_accounts_user_platform_acct
    unique (user_id, platform, platform_account_id)
);

create index if not exists idx_connected_accounts_user_id
  on public.connected_accounts (user_id);

create index if not exists idx_connected_accounts_status
  on public.connected_accounts (user_id, token_status);

drop trigger if exists trg_connected_accounts_updated_at on public.connected_accounts;
create trigger trg_connected_accounts_updated_at
  before update on public.connected_accounts
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Table: public.upload_logs
-- Unified background WorkManager queue history & per-platform metrics
-- ----------------------------------------------------------------------------
create table if not exists public.upload_logs (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references public.profiles (id) on delete cascade,
  account_id          uuid references public.connected_accounts (id) on delete set null,
  batch_id            uuid not null default gen_random_uuid(),
  work_manager_id     text,
  platform            public.social_platform not null,
  media_type          public.media_type not null default 'reel',
  media_storage_path  text,
  thumbnail_url       text,
  aspect_ratio        text,
  duration_seconds    integer check (duration_seconds is null or duration_seconds >= 0),
  title               text not null,
  caption             text not null default '',
  hashtags            text[] not null default '{}',
  platform_overrides  jsonb not null default '{}'::jsonb,
  status              public.upload_status not null default 'queued',
  progress_pct        smallint not null default 0 check (progress_pct between 0 and 100),
  retry_count         smallint not null default 0 check (retry_count >= 0),
  error_code          text,
  error_message       text,
  remote_post_id      text,
  remote_post_url     text,
  views_count         bigint not null default 0 check (views_count >= 0),
  likes_count         bigint not null default 0 check (likes_count >= 0),
  published_at        timestamptz,
  created_at          timestamptz not null default timezone('utc', now()),
  updated_at          timestamptz not null default timezone('utc', now())
);

create index if not exists idx_upload_logs_user_created
  on public.upload_logs (user_id, created_at desc);

create index if not exists idx_upload_logs_batch_id
  on public.upload_logs (batch_id);

create index if not exists idx_upload_logs_status
  on public.upload_logs (user_id, status);

create index if not exists idx_upload_logs_account_id
  on public.upload_logs (account_id);

drop trigger if exists trg_upload_logs_updated_at on public.upload_logs;
create trigger trg_upload_logs_updated_at
  before update on public.upload_logs
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Row Level Security (RLS) Policies — Strict Per-User Isolation
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.connected_accounts enable row level security;
alter table public.upload_logs enable row level security;

-- profiles: users can read, create, and update ONLY their own profile
-- (DELETE intentionally omitted; handled via auth.users ON DELETE CASCADE)
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- connected_accounts: full CRUD restricted strictly to auth.uid() = user_id
create policy "connected_accounts_select_own"
  on public.connected_accounts for select
  to authenticated
  using (auth.uid() = user_id);

create policy "connected_accounts_insert_own"
  on public.connected_accounts for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "connected_accounts_update_own"
  on public.connected_accounts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "connected_accounts_delete_own"
  on public.connected_accounts for delete
  to authenticated
  using (auth.uid() = user_id);

-- upload_logs: full CRUD restricted strictly to auth.uid() = user_id
create policy "upload_logs_select_own"
  on public.upload_logs for select
  to authenticated
  using (auth.uid() = user_id);

create policy "upload_logs_insert_own"
  on public.upload_logs for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "upload_logs_update_own"
  on public.upload_logs for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "upload_logs_delete_own"
  on public.upload_logs for delete
  to authenticated
  using (auth.uid() = user_id);
