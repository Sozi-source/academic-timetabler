-- ============================================================================
-- Migration: Allow Completed Students to Activate & Sign In to Student Portal
--
-- Problem:
--   Completed students (lifecycle_status = 'completed', e.g. CHN/M-1930/IC/23)
--   were blocked from both self-activating (/student/activate) and signing in
--   (/login, /student/login) because authenticate_student_portal() and
--   activate_student_portal_account() only permitted lifecycle_status in
--   ('admitted', 'active').
--
-- Fix:
--   Update authenticate_student_portal() and activate_student_portal_account()
--   to permit lifecycle_status in ('admitted', 'active', 'completed').
-- ============================================================================

begin;

create or replace function public.authenticate_student_portal(
  supplied_admission_number text,
  supplied_pin text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  credential_row record;
  next_attempt_count integer;
begin
  select
    student.id as student_id,
    student.lifecycle_status::text as lifecycle_status,
    credential.pin_hash,
    credential.is_active,
    credential.failed_login_attempts,
    credential.locked_until
  into credential_row
  from public.students as student
  join public.student_portal_credentials as credential
    on credential.student_id = student.id
  where upper(trim(student.admission_number)) = upper(trim(supplied_admission_number))
  order by student.created_at asc
  limit 1
  for update of credential;

  if not found then
    return null;
  end if;

  if not credential_row.is_active
     or credential_row.lifecycle_status not in ('admitted', 'active', 'completed')
  then
    return null;
  end if;

  if credential_row.locked_until is not null
     and credential_row.locked_until > now()
  then
    return null;
  end if;

  if credential_row.pin_hash = extensions.crypt(supplied_pin, credential_row.pin_hash) then
    update public.student_portal_credentials
    set
      last_login_at = now(),
      failed_login_attempts = 0,
      locked_until = null,
      updated_at = now()
    where student_id = credential_row.student_id;

    return credential_row.student_id;
  end if;

  next_attempt_count := coalesce(credential_row.failed_login_attempts, 0) + 1;

  update public.student_portal_credentials
  set
    failed_login_attempts =
      case
        when next_attempt_count >= 5 then 0
        else next_attempt_count
      end,
    locked_until =
      case
        when next_attempt_count >= 5 then now() + interval '15 minutes'
        else null
      end,
    updated_at = now()
  where student_id = credential_row.student_id;

  return null;
end;
$$;

revoke all
on function public.authenticate_student_portal(text, text)
from public;

grant execute
on function public.authenticate_student_portal(text, text)
to anon, authenticated;

create or replace function public.activate_student_portal_account(
  supplied_admission_number text,
  supplied_phone_number text,
  new_pin text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_student_id uuid;
  target_department_id uuid;
  clean_admission text;
  clean_phone text;
  clean_pin text;
  existing_phone text;
  new_hash text;
begin
  clean_admission := upper(trim(supplied_admission_number));
  clean_phone := regexp_replace(trim(supplied_phone_number), '\s+', '', 'g');
  clean_pin := trim(new_pin);

  if clean_admission = '' or clean_phone = '' or length(clean_pin) < 4 then
    raise exception 'Invalid input parameters for student account activation.';
  end if;

  -- 1. Find eligible student (admitted, active, or completed) by admission number
  select id, phone_number, department_id
  into target_student_id, existing_phone, target_department_id
  from public.students
  where upper(trim(admission_number)) = clean_admission
    and lifecycle_status in ('admitted', 'active', 'completed')
  order by created_at asc
  limit 1;

  if target_student_id is null then
    raise exception 'No active or completed student record found matching admission number: %', supplied_admission_number;
  end if;

  -- 2. Verify or update phone number
  if existing_phone is not null and trim(existing_phone) <> '' then
    -- Strip non-digits for resilient comparison
    if regexp_replace(existing_phone, '\D', '', 'g') <> regexp_replace(clean_phone, '\D', '', 'g') then
      raise exception 'Provided phone number does not match the registered student contact record.';
    end if;
  else
    -- Register contact phone number if previously unrecorded
    update public.students
    set phone_number = clean_phone,
        updated_at = now()
    where id = target_student_id;
  end if;

  -- 3. Hash the student's chosen preferred PIN/password
  new_hash := extensions.crypt(clean_pin, extensions.gen_salt('bf'));

  -- 4. Upsert into student_portal_credentials (using both issued_at and created_at)
  insert into public.student_portal_credentials (
    student_id,
    pin_hash,
    is_active,
    failed_login_attempts,
    locked_until,
    issued_at,
    created_at,
    updated_at
  )
  values (
    target_student_id,
    new_hash,
    true,
    0,
    null,
    now(),
    now(),
    now()
  )
  on conflict (student_id) do update
  set pin_hash = excluded.pin_hash,
      is_active = true,
      failed_login_attempts = 0,
      locked_until = null,
      updated_at = now();

  -- 5. Record audit access event if student_portal_access_events table exists
  begin
    insert into public.student_portal_access_events (
      student_id,
      department_id,
      event_type,
      actor_id
    )
    values (
      target_student_id,
      target_department_id,
      'activated',
      null
    );
  exception when others then
    -- Non-blocking: Do not fail activation if event logging table is missing or restricted
    null;
  end;

  return target_student_id;
end;
$$;

revoke all
on function public.activate_student_portal_account(text, text, text)
from public;

grant execute
on function public.activate_student_portal_account(text, text, text)
to anon, authenticated;

commit;
