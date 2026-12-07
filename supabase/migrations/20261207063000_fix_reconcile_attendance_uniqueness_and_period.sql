-- ============================================================
-- Migration: Scope reconcile_attendance_to_scheduled_sessions
--            to the target academic period, remove overly broad
--            participant_cohort_ids wildcard matching, and
--            guarantee (scheduled_session_id, session_date)
--            uniqueness before updating class_sessions.
-- ============================================================

begin;

drop function if exists public.reconcile_attendance_to_scheduled_sessions(uuid);

create or replace function public.reconcile_attendance_to_scheduled_sessions(
  target_academic_period_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  relinked_count integer := 0;
begin
  with candidate_matches as (
    select distinct on (cs.id)
      cs.id as class_session_id,
      cs.session_date,
      cs.status as class_status,
      cs.teaching_allocation_id as cs_allocation_id,
      ss.id as live_session_id,
      ss.teaching_allocation_id as ss_allocation_id,
      ts.starts_at as slot_starts_at,
      cs.starts_at as cs_starts_at
    from public.class_sessions cs
    join public.scheduled_sessions ss
      on ss.academic_period_id = target_academic_period_id
     and ss.status in ('draft', 'confirmed', 'locked')
     and (
       ss.teaching_allocation_id = cs.teaching_allocation_id
       or (
         ss.unit_id = cs.unit_id
         and (
           ss.cohort_id = cs.cohort_id
           or cs.cohort_id = any(coalesce(ss.participant_cohort_ids, '{}'::uuid[]))
           or cs.cohort_id is null
         )
       )
     )
    join public.working_days wd on wd.id = ss.working_day_id
    join public.time_slots ts on ts.id = ss.start_time_slot_id
    where (cs.academic_period_id = target_academic_period_id or cs.academic_period_id is null)
      and cs.status <> 'cancelled'
      and (
        cs.scheduled_session_id is null
        or not exists (
          select 1
          from public.scheduled_sessions s2
          where s2.id = cs.scheduled_session_id
            and s2.status in ('draft', 'confirmed', 'locked')
        )
      )
      and lower(wd.day_of_week::text) = lower(to_char(cs.session_date, 'FMDay'))
      and not exists (
        select 1
        from public.class_sessions occupied
        where occupied.scheduled_session_id = ss.id
          and occupied.session_date = cs.session_date
          and occupied.status <> 'cancelled'
          and occupied.id <> cs.id
      )
    order by
      cs.id,
      (case when ss.teaching_allocation_id = cs.teaching_allocation_id then 0 else 1 end),
      (case when ts.starts_at = cs.starts_at then 0 else 1 end),
      (case when ss.is_locked then 0 else 1 end),
      ss.id
  ),
  deduped_matches as (
    select distinct on (cm.live_session_id, cm.session_date)
      cm.class_session_id,
      cm.live_session_id
    from candidate_matches cm
    order by
      cm.live_session_id,
      cm.session_date,
      (case when cm.ss_allocation_id = cm.cs_allocation_id then 0 else 1 end),
      (case when cm.slot_starts_at = cm.cs_starts_at then 0 else 1 end),
      (case when cm.class_status = 'completed' then 0 when cm.class_status = 'open' then 1 else 2 end),
      cm.class_session_id
  ),
  updated as (
    update public.class_sessions cs
    set scheduled_session_id = dm.live_session_id,
        academic_period_id = coalesce(cs.academic_period_id, target_academic_period_id),
        updated_at = now()
    from deduped_matches dm
    where cs.id = dm.class_session_id
    returning cs.id
  )
  select count(*) into relinked_count from updated;

  return relinked_count;
end;
$$;

revoke all on function public.reconcile_attendance_to_scheduled_sessions(uuid) from public;
grant execute on function public.reconcile_attendance_to_scheduled_sessions(uuid) to authenticated;

comment on function public.reconcile_attendance_to_scheduled_sessions(uuid) is
  'Safely re-links active class_sessions within the target academic period to live scheduled_sessions without violating (scheduled_session_id, session_date) uniqueness.';

commit;
