-- ============================================================
-- Migration: 20261225001900_correct_deborah_kerubo_stage.sql
-- Corrects DEBORAH, KERUBO (DHN/M-5776/IC/25) from Y2S2 back
-- to Y2S1 (her actual DHN industrial attachment 1 stage) and
-- records an audit entry in student_stage_progression_events.
-- Idempotent: only applies if she is still assigned to Y2S2.
-- ============================================================

begin;

do $$
declare
  v_student record;
  v_y2s1_id uuid;
  v_y2s2_id uuid;
begin
  select
    s.id,
    s.department_id,
    s.programme_id,
    s.current_cohort_id,
    s.current_stage_id
  into v_student
  from public.students s
  where lower(trim(s.admission_number)) = lower('DHN/M-5776/IC/25')
  for update;

  if not found then
    return;
  end if;

  select id into v_y2s1_id
  from public.programme_stages
  where programme_id = v_student.programme_id
    and code = 'Y2S1'
    and is_active = true
  limit 1;

  select id into v_y2s2_id
  from public.programme_stages
  where programme_id = v_student.programme_id
    and code = 'Y2S2'
    and is_active = true
  limit 1;

  if v_y2s1_id is not null
     and v_y2s2_id is not null
     and v_student.current_stage_id = v_y2s2_id then
    update public.students
    set current_stage_id = v_y2s1_id,
        updated_at = now()
    where id = v_student.id;

    insert into public.student_stage_progression_events (
      department_id,
      student_id,
      programme_id,
      cohort_id,
      from_stage_id,
      to_stage_id,
      changed_by,
      note
    ) values (
      v_student.department_id,
      v_student.id,
      v_student.programme_id,
      v_student.current_cohort_id,
      v_y2s2_id,
      v_y2s1_id,
      null,
      'Corrected stage from Y2S2 to Y2S1 to match DHN first industrial attachment stage'
    );
  end if;
end $$;

commit;
