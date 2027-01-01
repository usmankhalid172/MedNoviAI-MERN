-- ============================================================================
-- MedNoviAI Phase 3: reviews, admin role, slot locking, payment method
-- Applied to live project zchrsfxmnujsvjbedmdc on 2027-01-01.
-- Apply manually in the Supabase SQL editor after reviewing.
-- Run AFTER 20261231_profiles_roles_verification.sql.
--
--   1. public.reviews: one review per completed appointment.
--   2. profiles.role may be 'admin' (set via SQL/service role only —
--      user_metadata can never grant admin, enforced in app roleGuard).
--   3. is_admin() helper + admin RLS policies (read profiles, approve
--      doctors, read appointments for counts), and the final
--      prevent_profile_privilege_change() with an is_admin() exception.
--   4. Partial unique index: one live booking per doctor/date/time
--      (idempotent; same index as supabase/appointment_booking.sql).
--   5. appointments.payment_method ('pay_at_clinic' | 'advance_wallet').
-- ============================================================================

begin;

-- 1. Reviews ------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique
    references public.appointments (id) on delete cascade,
  patient_id uuid not null references auth.users (id) on delete cascade,
  doctor_id uuid not null,
  rating int not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now()
);

create index if not exists reviews_doctor_id_idx
  on public.reviews (doctor_id, created_at desc);

alter table public.reviews enable row level security;

drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read"
  on public.reviews for select
  using (true);

-- Patient inserts only their own review, only for their own completed
-- appointment with that doctor. Unique appointment_id stops duplicates.
drop policy if exists "reviews_patient_insert" on public.reviews;
create policy "reviews_patient_insert"
  on public.reviews for insert
  with check (
    auth.uid() = patient_id
    and exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and a.patient_id = auth.uid()
        and a.doctor_id = reviews.doctor_id
        and a.status = 'completed'
    )
  );

-- 2. Admin role ----------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('patient', 'doctor', 'admin'));

-- Promote an admin manually (replace email, run once):
-- update public.profiles set role = 'admin' where email = 'you@example.com';

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Final version of the Phase 2 privilege guard (is_admin() only exists
-- from this migration on): role / verification changes are allowed for
-- service_role, empty-JWT sessions (SQL editor / direct postgres), and
-- admins acting through the app; everyone else is blocked.
create or replace function public.prevent_profile_privilege_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') not in ('service_role', '')
     and not public.is_admin() then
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

-- 3. Admin RLS ------------------------------------------------------------------
drop policy if exists "profiles_admin_read" on public.profiles;
create policy "profiles_admin_read"
  on public.profiles for select
  using (public.is_admin());

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "doctors_admin_update" on public.doctors;
create policy "doctors_admin_update"
  on public.doctors for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "appointments_admin_read" on public.appointments;
create policy "appointments_admin_read"
  on public.appointments for select
  using (public.is_admin());

-- NOTE: prevent_profile_privilege_change (final version above) lets
-- is_admin() users change role/verification through the app, so admin
-- approve/reject can update both doctors and profiles.

-- 4. Slot locking (double-booking guard) ---------------------------------------
-- Fails if duplicate live bookings already exist for a slot; resolve
-- duplicates first (see supabase/appointment_booking_all_in_one.sql).
create unique index if not exists appointments_doctor_slot_unique
  on public.appointments (doctor_id, appointment_date, appointment_time)
  where status in ('pending', 'confirmed');

-- 5. Payment method --------------------------------------------------------------
alter table public.appointments
  add column if not exists payment_method text
    check (payment_method in ('pay_at_clinic', 'advance_wallet'));

commit;
