-- ============================================================================
-- MedNoviAI Phase 2: server-side roles + doctor verification
-- Applied to live project zchrsfxmnujsvjbedmdc on 2027-01-01 (with the
-- additive-column, empty-JWT and grandfathering corrections below, which
-- the live database required). Apply manually in the Supabase SQL editor
-- (or supabase CLI) against other projects, after reviewing.
--
-- What it does:
--   1. public.profiles: one row per auth user, role stored server-side
--      (user_metadata is user-editable and must not stay authoritative).
--   2. RLS: users read/update only their own profile; role and
--      verification_status cannot be changed by the user themselves
--      (only service_role / SQL editor / future admin backend).
--   3. Doctor verification columns on profiles AND doctors:
--      verification_status ('pending' | 'verified' | 'rejected'),
--      pmdc_number.
--   4. Trigger: new auth users get a profiles row automatically.
--   5. Backfill profiles for existing auth users from user_metadata.
--      Existing doctors are marked 'verified' so the public listing
--      does not empty out on day one — review them manually after.
-- ============================================================================

begin;

-- 1. profiles table -----------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'patient'
    check (role in ('patient', 'doctor')),
  specialty text,
  pmdc_number text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The live profiles table already existed without several of these
-- columns, so add any that are missing (no-op on a fresh database).
alter table public.profiles
  add column if not exists email text,
  add column if not exists full_name text,
  add column if not exists role text not null default 'patient',
  add column if not exists specialty text,
  add column if not exists pmdc_number text,
  add column if not exists verification_status text not null default 'pending',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

-- Patients do not need verification; only doctors start as pending.
-- (Enforced in app logic + the trigger below.)

-- 2. Doctor verification columns on the existing doctors table ----------------
alter table public.doctors
  add column if not exists verification_status text
    check (verification_status in ('pending', 'verified', 'rejected')),
  add column if not exists pmdc_number text;

-- Existing listed doctors stay visible until manually reviewed.
update public.doctors
set verification_status = 'verified'
where verification_status is null;

alter table public.doctors
  alter column verification_status set default 'pending';

-- 3. RLS on profiles ------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Users must not promote themselves: block role / verification changes
-- from the anon/authenticated roles. Allowed: service_role, and an empty
-- JWT role claim (SQL editor / direct postgres sessions have no JWT).
-- Migration 2 replaces this with the final version that also allows
-- public.is_admin().
create or replace function public.prevent_profile_privilege_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') not in ('service_role', '') then
    if new.role is distinct from old.role then
      raise exception 'role can only be changed by an administrator';
    end if;
    if new.verification_status is distinct from old.verification_status then
      raise exception 'verification_status can only be changed by an administrator';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_prevent_privilege_change on public.profiles;
create trigger profiles_prevent_privilege_change
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_change();

-- 4. Auto-create profile on signup ---------------------------------------------
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text := coalesce(new.raw_user_meta_data ->> 'role', 'patient');
begin
  if v_role not in ('patient', 'doctor') then
    v_role := 'patient';
  end if;

  insert into public.profiles (
    id, email, full_name, role, specialty, pmdc_number, verification_status
  )
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'name',
    v_role,
    new.raw_user_meta_data ->> 'specialty',
    new.raw_user_meta_data ->> 'pmdc_number',
    case when v_role = 'doctor' then 'pending' else 'verified' end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_user_profile();

-- 5. Backfill existing users -----------------------------------------------------
insert into public.profiles (
  id, email, full_name, role, specialty, pmdc_number, verification_status
)
select
  u.id,
  u.email,
  u.raw_user_meta_data ->> 'name',
  case
    when u.raw_user_meta_data ->> 'role' = 'doctor' then 'doctor'
    else 'patient'
  end,
  u.raw_user_meta_data ->> 'specialty',
  u.raw_user_meta_data ->> 'pmdc_number',
  -- Existing doctors grandfathered as verified; review manually.
  'verified'
from auth.users u
on conflict (id) do nothing;

-- Grandfather everyone who already existed when this migration ran:
-- pre-existing profiles rows (created before the verification columns
-- existed) default to 'pending', so mark them verified. New doctor
-- signups still start as 'pending' via the trigger above. Do not re-run
-- this statement later, or genuinely pending doctors would be verified.
update public.profiles
set verification_status = 'verified'
where verification_status = 'pending';

commit;

-- Verification (run after applying):
--   select role, verification_status, count(*) from public.profiles group by 1, 2;
--   select verification_status, count(*) from public.doctors group by 1;
