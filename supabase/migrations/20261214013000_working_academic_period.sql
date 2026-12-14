begin;

-- ============================================================================
-- Sticky Working Academic Period (Per-User Workspace Context)
--
-- Decouples the live institutional period (academic_periods.status = 'active')
-- from the individual administrator/staff member's working semester so
-- preparing upcoming timetables or reviewing past semesters stays locked across
-- pages until explicitly switched.
-- ============================================================================

alter table public.profiles
  add column if not exists active_academic_period_id uuid
    references public.academic_periods(id)
    on delete set null;

create index if not exists profiles_active_academic_period_idx
  on public.profiles (active_academic_period_id);

create or replace function public.set_active_working_period(
  p_period_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_period_status text;
begin
  v_user_id := (select auth.uid());

  if v_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication required';
  end if;

  if not public.current_user_has_role(
    array['system_admin', 'hod', 'trainer']::public.app_role[]
  ) then
    raise exception using
      errcode = '42501',
      message = 'You are not authorized to switch the working semester';
  end if;

  if p_period_id is not null then
    select period.status::text
    into v_period_status
    from public.academic_periods as period
    where period.id = p_period_id;

    if v_period_status is null then
      raise exception using
        errcode = 'P0002',
        message = 'The selected Academic Period was not found';
    end if;

    if v_period_status = 'archived' then
      raise exception using
        errcode = '22023',
        message = 'Archived Academic Periods cannot be selected as a working semester';
    end if;
  end if;

  update public.profiles
  set active_academic_period_id = p_period_id
  where id = v_user_id
    and is_active = true;

  if not found then
    raise exception using
      errcode = '42501',
      message = 'Active profile not found';
  end if;
end;
$$;

revoke all
on function public.set_active_working_period(uuid)
from public;

grant execute
on function public.set_active_working_period(uuid)
to authenticated;

comment on function public.set_active_working_period(uuid) is
  'Persists the authenticated user sticky working Academic Period (or resets to NULL to follow the live active period).';

commit;
