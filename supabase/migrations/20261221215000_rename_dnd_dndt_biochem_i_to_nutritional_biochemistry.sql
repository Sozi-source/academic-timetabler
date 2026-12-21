-- Rename DND 2305 and DNDT 1105 from Biochemistry I to Nutritional Biochemistry
-- with 4 hours/week theory (2 x 120 min sessions), leaving DHN 2203 unchanged.
-- Move DND 2305 and DNDT 1105 into their own active equivalence group so DHN 2203
-- remains in the Biochemistry I equivalence group.
-- Scope period schedule updates strictly to JAN-APR-27; do not modify SEP-DEC-26
-- or SEP-DEC-29 offerings, allocations, teaching offerings, or scheduled sessions.
-- Leave scheduled_sessions and published timetable versions untouched for timetabler UI scheduling.

begin;

do $$
declare
  v_dept_id uuid;
  v_actor_id uuid;
  v_dnd_unit_id uuid;
  v_dndt_unit_id uuid;
  v_new_group_id uuid;
  v_jan_apr_27_id uuid;
begin
  select u.id, p.department_id
  into v_dnd_unit_id, v_dept_id
  from public.units u
  join public.programmes p on p.id = u.programme_id
  where upper(trim(u.code)) = 'DND 2305'
  limit 1;

  select u.id
  into v_dndt_unit_id
  from public.units u
  where upper(trim(u.code)) = 'DNDT 1105'
  limit 1;

  if v_dnd_unit_id is null or v_dndt_unit_id is null then
    raise exception 'Expected units DND 2305 and DNDT 1105 were not found';
  end if;

  -- 1. Update DND 2305 and DNDT 1105 unit records (leave DHN 2203 untouched)
  update public.units
  set
    name = 'Nutritional Biochemistry',
    theory_hours = 4,
    practical_hours = 0,
    weekly_sessions = 2,
    notes = 'Curriculum contact load: 48 hours/semester. Renamed from Biochemistry I to Nutritional Biochemistry (4h theory/week; 2 x 120 min sessions).',
    updated_at = now()
  where id = v_dnd_unit_id;

  update public.units
  set
    name = 'Nutritional Biochemistry',
    theory_hours = 4,
    practical_hours = 0,
    weekly_sessions = 2,
    notes = 'Created automatically from Units on Offer import. Renamed from Biochemistry I to Nutritional Biochemistry (4h theory/week; 2 x 120 min sessions).',
    updated_at = now()
  where id = v_dndt_unit_id;

  -- 2. Split DND 2305 and DNDT 1105 into their own Nutritional Biochemistry equivalence group
  --    so DHN 2203 remains in Biochemistry I.
  select g.approved_by
  into v_actor_id
  from public.unit_equivalence_groups g
  where g.department_id = v_dept_id
    and g.canonical_key = 'biochemistry i'
  limit 1;

  if v_actor_id is null then
    select u.created_by into v_actor_id from public.units u where u.id = v_dnd_unit_id;
  end if;

  select g.id
  into v_new_group_id
  from public.unit_equivalence_groups g
  where g.department_id is not distinct from v_dept_id
    and g.canonical_key = 'nutritional biochemistry'
  limit 1;

  if v_new_group_id is null then
    insert into public.unit_equivalence_groups (
      canonical_name,
      canonical_key,
      department_id,
      status,
      notes,
      approved_by,
      approved_at
    ) values (
      'Nutritional Biochemistry',
      'nutritional biochemistry',
      v_dept_id,
      'active',
      'Split from Biochemistry I for DND 2305 and DNDT 1105 (DHN 2203 remains Biochemistry I).',
      v_actor_id,
      now()
    )
    returning id into v_new_group_id;
  end if;

  -- Move existing already-approved membership rows WITHOUT touching the `status`
  -- column so the AFTER INSERT OR UPDATE OF status trigger
  -- `auto_merge_on_equivalence_approved` does not invoke department-scoped
  -- offering merging outside a user session. Only insert if missing.
  update public.unit_equivalence_members
  set
    equivalence_group_id = v_new_group_id,
    approved_by = v_actor_id,
    approved_at = now(),
    notes = 'Renamed from Biochemistry I to Nutritional Biochemistry'
  where unit_id in (v_dnd_unit_id, v_dndt_unit_id)
    and equivalence_group_id is distinct from v_new_group_id;

  insert into public.unit_equivalence_members (
    equivalence_group_id,
    unit_id,
    status,
    approved_by,
    approved_at,
    notes
  )
  select
    v_new_group_id,
    missing_unit.unit_id,
    'approved',
    v_actor_id,
    now(),
    'Renamed from Biochemistry I to Nutritional Biochemistry'
  from unnest(array[v_dnd_unit_id, v_dndt_unit_id]) as missing_unit(unit_id)
  where not exists (
    select 1
    from public.unit_equivalence_members existing_member
    where existing_member.unit_id = missing_unit.unit_id
  );

  -- 3. Update JAN-APR-27 only (leave SEP-DEC-26 and SEP-DEC-29 untouched)
  select id
  into v_jan_apr_27_id
  from public.academic_periods
  where code = 'JAN-APR-27'
  limit 1;

  if v_jan_apr_27_id is not null then
    update public.unit_offerings
    set
      weekly_sessions = 2,
      session_duration_minutes = 120,
      updated_at = now()
    where academic_period_id = v_jan_apr_27_id
      and unit_id in (v_dnd_unit_id, v_dndt_unit_id)
      and status = 'active';

    update public.teaching_allocations
    set
      weekly_sessions = 2,
      session_duration_minutes = 120,
      updated_at = now()
    where academic_period_id = v_jan_apr_27_id
      and unit_id in (v_dnd_unit_id, v_dndt_unit_id)
      and status = 'active';
  end if;
end $$;

commit;
