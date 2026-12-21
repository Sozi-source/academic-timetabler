-- Remove leftover draft offerings/shared-class drafts from the accidental SEP-DEC-29 period.
-- Safety guards ensure no teaching_allocations, scheduled_sessions, or cross-period references exist.
-- Preserves the SEP-DEC-29 academic_periods row, working_days, time_slots, and trainer_availability.

begin;

do $$
declare
  v_period_id uuid;
begin
  select id
  into v_period_id
  from public.academic_periods
  where code = 'SEP-DEC-29'
    and status = 'planned'
  limit 1;

  if v_period_id is null then
    return;
  end if;

  if exists (
    select 1 from public.teaching_allocations where academic_period_id = v_period_id
  ) or exists (
    select 1 from public.scheduled_sessions where academic_period_id = v_period_id
  ) or exists (
    select 1
    from public.teaching_allocations a
    join public.unit_offerings o on o.id = a.source_unit_offering_id
    where o.academic_period_id = v_period_id
  ) or exists (
    select 1
    from public.teaching_allocations a
    join public.teaching_offerings t on t.id = a.teaching_offering_id
    where t.academic_period_id = v_period_id
  ) or exists (
    select 1
    from public.teaching_offering_participants p
    join public.unit_offerings o on o.id = p.unit_offering_id
    join public.teaching_offerings t on t.id = p.teaching_offering_id
    where o.academic_period_id = v_period_id
      and t.academic_period_id <> v_period_id
  ) then
    raise exception 'Refusing to purge SEP-DEC-29 drafts: active allocations, sessions, or cross-period references exist';
  end if;

  delete from public.unit_offering_fixed_slots
  where unit_offering_id in (
    select id from public.unit_offerings where academic_period_id = v_period_id
  );

  delete from public.teaching_offering_participants
  where teaching_offering_id in (
    select id from public.teaching_offerings where academic_period_id = v_period_id
  );

  delete from public.unit_offerings
  where academic_period_id = v_period_id;

  delete from public.teaching_offerings
  where academic_period_id = v_period_id;
end $$;

commit;
