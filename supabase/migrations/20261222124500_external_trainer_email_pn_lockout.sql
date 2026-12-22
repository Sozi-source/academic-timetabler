-- Upgrade external_trainer_access_pins to support:
--   1. Email + exact uppercase staff_number initial login
--   2. Mandatory first-login change to a trainer-chosen 6+ digit code
--   3. Account lockout after 3 consecutive failed attempts requiring admin unlock
--   4. Non-unique credential hashes (so trainers cannot collide on chosen codes)
--
-- Backward compatible: preserves all existing columns and adds defaults.

begin;

alter table public.external_trainer_access_pins
  add column if not exists must_change_code boolean not null default true,
  add column if not exists failed_attempts integer not null default 0,
  add column if not exists locked_at timestamptz,
  add column if not exists locked_reason text,
  add column if not exists credential_changed_at timestamptz,
  add column if not exists unlocked_by uuid references public.profiles(id) on delete set null,
  add column if not exists unlocked_at timestamptz;

alter table public.external_trainer_access_pins
  drop constraint if exists external_trainer_access_pins_pin_hash_key;

comment on table public.external_trainer_access_pins is
  'Stores salted scrypt (or initial SHA-256 staff-number) credential hashes, first-login change flag, and 3-attempt lockout state for external trainers. Service-role only.';

-- Atomically increment failed attempts for a trainer and lock at 3 consecutive failures.
create or replace function public.record_external_trainer_failed_attempt(
  target_trainer_id uuid
)
returns table (
  failed_attempts integer,
  is_locked boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  update public.external_trainer_access_pins as pins
  set
    failed_attempts = pins.failed_attempts + 1,
    locked_at = case
      when pins.failed_attempts + 1 >= 3 and pins.locked_at is null then now()
      else pins.locked_at
    end,
    locked_reason = case
      when pins.failed_attempts + 1 >= 3 and pins.locked_at is null
        then 'Locked after 3 failed sign-in attempts'
      else pins.locked_reason
    end,
    updated_at = now()
  where pins.trainer_id = target_trainer_id
  returning pins.failed_attempts, (pins.locked_at is not null);
end;
$$;

revoke all on function public.record_external_trainer_failed_attempt(uuid)
  from public, anon, authenticated;
grant execute on function public.record_external_trainer_failed_attempt(uuid)
  to service_role;

-- Reset consecutive failed attempts after a successful login (never unlocks a locked account).
create or replace function public.reset_external_trainer_failed_attempts(
  target_trainer_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.external_trainer_access_pins
  set
    failed_attempts = 0,
    updated_at = now()
  where trainer_id = target_trainer_id
    and locked_at is null
    and failed_attempts <> 0;
end;
$$;

revoke all on function public.reset_external_trainer_failed_attempts(uuid)
  from public, anon, authenticated;
grant execute on function public.reset_external_trainer_failed_attempts(uuid)
  to service_role;

-- Seed/reset all active linked trainer accounts (role = 'trainer' only;
-- excludes system_admin/hod and unlinked trainers without accounts) to use
-- their exact uppercase staff_number as their initial default code.
insert into public.external_trainer_access_pins (
  trainer_id,
  pin_hash,
  issued_by,
  must_change_code,
  failed_attempts,
  locked_at,
  locked_reason,
  credential_changed_at,
  updated_at
)
select
  t.id,
  encode(sha256(convert_to(trim(t.staff_number), 'UTF8')), 'hex'),
  existing.issued_by,
  true,
  0,
  null,
  null,
  null,
  now()
from public.trainers t
join public.profiles p
  on p.id = t.profile_id
left join public.external_trainer_access_pins existing
  on existing.trainer_id = t.id
where t.is_active = true
  and p.is_active = true
  and p.role = 'trainer'
  and nullif(trim(t.staff_number), '') is not null
  and trim(t.staff_number) = upper(trim(t.staff_number))
  and trim(t.staff_number) ~ '^[A-Z0-9/-]+$'
on conflict (trainer_id) do update set
  pin_hash = excluded.pin_hash,
  must_change_code = true,
  failed_attempts = 0,
  locked_at = null,
  locked_reason = null,
  credential_changed_at = null,
  updated_at = now();

commit;
