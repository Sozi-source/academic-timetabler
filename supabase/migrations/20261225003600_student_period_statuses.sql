-- ============================================================
-- Migration: 20261225003600_student_period_statuses.sql
-- Adds per-academic-period student status snapshots so planned,
-- active, and historical semesters have isolated statuses
-- driven by the global WorkingSemesterSwitcher.
--
-- Backward-compatible:
-- - public.students retains lifecycle_status, academic_phase,
--   and current_stage_id for attendance, assessment, and portals.
-- - Existing live (active) period is snapshotted once.
-- - Planned periods (e.g. JAN-APR-27) start empty until explicitly
--   initialized or populated via rollover review.
-- - Activating a prepared period syncs its snapshot to students.
-- ============================================================

begin;

create table if not exists public.student_period_statuses (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  academic_period_id uuid not null references public.academic_periods(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  lifecycle_status public.student_lifecycle_status not null,
  academic_phase public.student_academic_phase not null,
  current_stage_id uuid references public.programme_stages(id) on delete set null,
  source text not null default 'manual'
    check (source in ('snapshot', 'rollover', 'manual')),
  updated_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, academic_period_id)
);

create index if not exists student_period_statuses_period_dept_idx
  on public.student_period_statuses (academic_period_id, department_id, lifecycle_status);

create index if not exists student_period_statuses_student_period_idx
  on public.student_period_statuses (student_id, academic_period_id);

alter table public.student_period_statuses enable row level security;

revoke all on table public.student_period_statuses from public, anon, authenticated;
grant select on table public.student_period_statuses to authenticated;

drop policy if exists student_period_statuses_department_select
  on public.student_period_statuses;
create policy student_period_statuses_department_select
  on public.student_period_statuses
  for select
  to authenticated
  using (public.current_user_can_manage_department(department_id));

-- One-time idempotent snapshot of the currently active period (e.g. SEP-DEC-26).
-- Planned periods such as JAN-APR-27 are intentionally left empty until initialized.
do $$
declare
  v_active_period_id uuid;
begin
  select id into v_active_period_id
  from public.academic_periods
  where status = 'active'
  order by starts_on desc nulls last, created_at desc
  limit 1;

  if v_active_period_id is not null then
    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by
    )
    select
      s.department_id,
      v_active_period_id,
      s.id,
      s.lifecycle_status,
      s.academic_phase,
      s.current_stage_id,
      'snapshot',
      null
    from public.students s
    on conflict (student_id, academic_period_id) do nothing;
  end if;
end $$;

-- Helper: map virtual status text to lifecycle_status + academic_phase
create or replace function public.resolve_virtual_student_status(
  target_status text
)
returns table (
  lifecycle_status public.student_lifecycle_status,
  academic_phase public.student_academic_phase
)
language plpgsql
immutable
set search_path = ''
as $$
begin
  case target_status
    when 'in_class', 'active' then
      return query select 'active'::public.student_lifecycle_status, 'in_class'::public.student_academic_phase;
    when 'on_attachment' then
      return query select 'active'::public.student_lifecycle_status, 'attachment'::public.student_academic_phase;
    when 'deferred' then
      return query select 'deferred'::public.student_lifecycle_status, 'deferred'::public.student_academic_phase;
    when 'suspended' then
      return query select 'suspended'::public.student_lifecycle_status, 'in_class'::public.student_academic_phase;
    when 'dropped_out' then
      return query select 'dropped_out'::public.student_lifecycle_status, 'dropped_out'::public.student_academic_phase;
    when 'completed' then
      return query select 'completed'::public.student_lifecycle_status, 'awaiting_graduation'::public.student_academic_phase;
    when 'graduated' then
      return query select 'graduated'::public.student_lifecycle_status, 'graduated'::public.student_academic_phase;
    else
      raise exception using errcode = '22023', message = 'Invalid target status';
  end case;
end;
$$;

revoke all on function public.resolve_virtual_student_status(text) from public, anon;
grant execute on function public.resolve_virtual_student_status(text) to authenticated;

-- Initialize a target period's student_period_statuses from the live active period
-- (or public.students if no active snapshot exists). Never overwrites existing rows.
create or replace function public.initialize_student_period_statuses(
  target_academic_period_id uuid,
  source_academic_period_id uuid default null,
  include_historical boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_department_id uuid;
  v_target_status text;
  v_source_id uuid;
  v_inserted_count integer := 0;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication is required';
  end if;

  if not public.current_user_has_role(array['hod', 'system_admin']::public.app_role[]) then
    raise exception using
      errcode = '42501',
      message = 'Only an HOD or system administrator can initialize semester student statuses';
  end if;

  v_department_id := public.current_user_primary_department_id();
  if v_department_id is null or not public.current_user_can_manage_department(v_department_id) then
    raise exception using errcode = '42501', message = 'Select an authorized working department';
  end if;

  select status::text into v_target_status
  from public.academic_periods
  where id = target_academic_period_id;

  if v_target_status is null then
    raise exception using errcode = 'P0002', message = 'Academic period not found';
  end if;

  if v_target_status = 'archived' then
    raise exception using errcode = '22023', message = 'Cannot initialize statuses for an archived period';
  end if;

  v_source_id := source_academic_period_id;
  if v_source_id is null then
    select id into v_source_id
    from public.academic_periods
    where status = 'active'
      and id <> target_academic_period_id
    order by starts_on desc nulls last, created_at desc
    limit 1;
  end if;

  if v_source_id is not null and exists (
    select 1
    from public.student_period_statuses sps
    where sps.academic_period_id = v_source_id
      and sps.department_id = v_department_id
  ) then
    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by
    )
    select
      sps.department_id,
      target_academic_period_id,
      sps.student_id,
      sps.lifecycle_status,
      sps.academic_phase,
      sps.current_stage_id,
      'rollover',
      auth.uid()
    from public.student_period_statuses sps
    where sps.academic_period_id = v_source_id
      and sps.department_id = v_department_id
      and (
        include_historical
        or sps.lifecycle_status in ('admitted', 'active', 'deferred', 'suspended')
      )
    on conflict (student_id, academic_period_id) do nothing;
  else
    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by
    )
    select
      s.department_id,
      target_academic_period_id,
      s.id,
      s.lifecycle_status,
      s.academic_phase,
      s.current_stage_id,
      'rollover',
      auth.uid()
    from public.students s
    where s.department_id = v_department_id
      and (
        include_historical
        or s.lifecycle_status in ('admitted', 'active', 'deferred', 'suspended')
      )
    on conflict (student_id, academic_period_id) do nothing;
  end if;

  get diagnostics v_inserted_count = row_count;

  return jsonb_build_object(
    'inserted_count', v_inserted_count,
    'target_academic_period_id', target_academic_period_id,
    'source_academic_period_id', v_source_id,
    'include_historical', include_historical
  );
end;
$$;

revoke all on function public.initialize_student_period_statuses(uuid, uuid, boolean) from public, anon;
grant execute on function public.initialize_student_period_statuses(uuid, uuid, boolean) to authenticated;

-- Bulk period-scoped student status updater.
-- - For archived/closed periods: rejected (read-only history).
-- - For planned periods: writes ONLY to student_period_statuses (leaves active period untouched).
-- - For active period: delegates to batch_set_student_status AND syncs student_period_statuses.
create or replace function public.batch_set_student_period_status(
  target_student_ids uuid[],
  target_academic_period_id uuid,
  target_status text,
  effective_date date default current_date,
  progression_note text default null,
  status_source text default 'manual'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_period_status text;
  v_lifecycle public.student_lifecycle_status;
  v_phase public.student_academic_phase;
  v_source text := case when status_source in ('snapshot', 'rollover', 'manual') then status_source else 'manual' end;
  normalized_ids uuid[];
  requested_count integer := 0;
  updated_count integer := 0;
  skipped_count integer := 0;
  student_rec record;
  existing_rec record;
  live_result jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication is required';
  end if;

  if not public.current_user_has_role(array['hod', 'system_admin']::public.app_role[]) then
    raise exception using
      errcode = '42501',
      message = 'Only an HOD or system administrator can update student statuses';
  end if;

  select status::text into v_period_status
  from public.academic_periods
  where id = target_academic_period_id;

  if v_period_status is null then
    raise exception using errcode = 'P0002', message = 'Academic period not found';
  end if;

  if v_period_status = 'archived' then
    raise exception using errcode = '22023', message = 'Historical periods are read-only';
  end if;

  select r.lifecycle_status, r.academic_phase
  into v_lifecycle, v_phase
  from public.resolve_virtual_student_status(target_status) r;

  select coalesce(array_agg(distinct id), '{}'::uuid[])
  into normalized_ids
  from unnest(coalesce(target_student_ids, '{}'::uuid[])) as id
  where id is not null;

  requested_count := cardinality(normalized_ids);
  if requested_count = 0 then
    raise exception using errcode = '22023', message = 'Select at least one student';
  end if;

  if v_period_status = 'active' then
    live_result := public.batch_set_student_status(
      normalized_ids,
      target_status,
      effective_date,
      progression_note
    );

    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by,
      updated_at
    )
    select
      s.department_id,
      target_academic_period_id,
      s.id,
      s.lifecycle_status,
      s.academic_phase,
      s.current_stage_id,
      v_source,
      auth.uid(),
      now()
    from public.students s
    where s.id = any(normalized_ids)
    on conflict (student_id, academic_period_id) do update
      set lifecycle_status = excluded.lifecycle_status,
          academic_phase = excluded.academic_phase,
          current_stage_id = excluded.current_stage_id,
          source = excluded.source,
          updated_by = excluded.updated_by,
          updated_at = now();

    return live_result;
  end if;

  -- Planned period: update only student_period_statuses without mutating live students.
  for student_rec in
    select s.id, s.department_id, s.current_stage_id
    from public.students s
    where s.id = any(normalized_ids)
    order by s.id
  loop
    if not public.current_user_can_manage_department(student_rec.department_id) then
      raise exception using
        errcode = '42501',
        message = 'You do not have permission to manage one or more selected students';
    end if;

    select lifecycle_status, academic_phase, current_stage_id
    into existing_rec
    from public.student_period_statuses
    where student_id = student_rec.id
      and academic_period_id = target_academic_period_id
    for update;

    if found
       and existing_rec.lifecycle_status = v_lifecycle
       and existing_rec.academic_phase = v_phase then
      skipped_count := skipped_count + 1;
      continue;
    end if;

    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by,
      updated_at
    ) values (
      student_rec.department_id,
      target_academic_period_id,
      student_rec.id,
      v_lifecycle,
      v_phase,
      coalesce(existing_rec.current_stage_id, student_rec.current_stage_id),
      v_source,
      auth.uid(),
      now()
    )
    on conflict (student_id, academic_period_id) do update
      set lifecycle_status = excluded.lifecycle_status,
          academic_phase = excluded.academic_phase,
          source = excluded.source,
          updated_by = excluded.updated_by,
          updated_at = now();

    updated_count := updated_count + 1;
  end loop;

  skipped_count := skipped_count + greatest(requested_count - updated_count - skipped_count, 0);

  return jsonb_build_object(
    'requested_count', requested_count,
    'updated_count', updated_count,
    'skipped_count', skipped_count,
    'target_status', target_status
  );
end;
$$;

revoke all on function public.batch_set_student_period_status(uuid[], uuid, text, date, text, text) from public, anon;
grant execute on function public.batch_set_student_period_status(uuid[], uuid, text, date, text, text) to authenticated;

-- Period-scoped return-from-attachment + stage advancement.
-- Planned periods update only student_period_statuses; active periods also update public.students.
create or replace function public.rollover_return_from_attachment_for_period(
  target_student_ids uuid[],
  target_academic_period_id uuid,
  effective_date date default current_date,
  progression_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_period_status text;
  normalized_ids uuid[];
  requested_count integer := 0;
  returned_count integer := 0;
  stage_advanced_count integer := 0;
  skipped_count integer := 0;
  student_rec record;
  next_stage_id uuid;
  live_result jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication is required';
  end if;

  if not public.current_user_has_role(array['hod', 'system_admin']::public.app_role[]) then
    raise exception using
      errcode = '42501',
      message = 'Only an HOD or system administrator can roll over students';
  end if;

  select status::text into v_period_status
  from public.academic_periods
  where id = target_academic_period_id;

  if v_period_status is null then
    raise exception using errcode = 'P0002', message = 'Academic period not found';
  end if;

  if v_period_status = 'archived' then
    raise exception using errcode = '22023', message = 'Historical periods are read-only';
  end if;

  select coalesce(array_agg(distinct id), '{}'::uuid[])
  into normalized_ids
  from unnest(coalesce(target_student_ids, '{}'::uuid[])) as id
  where id is not null;

  requested_count := cardinality(normalized_ids);
  if requested_count = 0 then
    raise exception using errcode = '22023', message = 'Select at least one student';
  end if;

  if v_period_status = 'active' then
    live_result := public.rollover_return_from_attachment(
      normalized_ids,
      effective_date,
      progression_note
    );

    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by,
      updated_at
    )
    select
      s.department_id,
      target_academic_period_id,
      s.id,
      s.lifecycle_status,
      s.academic_phase,
      s.current_stage_id,
      'rollover',
      auth.uid(),
      now()
    from public.students s
    where s.id = any(normalized_ids)
    on conflict (student_id, academic_period_id) do update
      set lifecycle_status = excluded.lifecycle_status,
          academic_phase = excluded.academic_phase,
          current_stage_id = excluded.current_stage_id,
          source = excluded.source,
          updated_by = excluded.updated_by,
          updated_at = now();

    return live_result;
  end if;

  for student_rec in
    select
      s.id,
      s.department_id,
      s.programme_id,
      coalesce(sps.lifecycle_status, s.lifecycle_status) as lifecycle_status,
      coalesce(sps.academic_phase, s.academic_phase) as academic_phase,
      coalesce(sps.current_stage_id, s.current_stage_id) as current_stage_id,
      ps.sequence_number
    from public.students s
    left join public.student_period_statuses sps
      on sps.student_id = s.id
     and sps.academic_period_id = target_academic_period_id
    left join public.programme_stages ps
      on ps.id = coalesce(sps.current_stage_id, s.current_stage_id)
    where s.id = any(normalized_ids)
    order by s.id
  loop
    if not public.current_user_can_manage_department(student_rec.department_id) then
      raise exception using
        errcode = '42501',
        message = 'You do not have permission to manage one or more selected students';
    end if;

    if student_rec.lifecycle_status not in ('admitted', 'active')
       or student_rec.academic_phase is distinct from 'attachment'::public.student_academic_phase then
      skipped_count := skipped_count + 1;
      continue;
    end if;

    next_stage_id := null;
    if student_rec.current_stage_id is not null and student_rec.sequence_number is not null then
      select candidate.id
      into next_stage_id
      from public.programme_stages candidate
      where candidate.programme_id = student_rec.programme_id
        and candidate.is_active = true
        and candidate.sequence_number = student_rec.sequence_number + 1
      limit 1;
    end if;

    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by,
      updated_at
    ) values (
      student_rec.department_id,
      target_academic_period_id,
      student_rec.id,
      student_rec.lifecycle_status,
      'in_class'::public.student_academic_phase,
      coalesce(next_stage_id, student_rec.current_stage_id),
      'rollover',
      auth.uid(),
      now()
    )
    on conflict (student_id, academic_period_id) do update
      set lifecycle_status = excluded.lifecycle_status,
          academic_phase = 'in_class'::public.student_academic_phase,
          current_stage_id = coalesce(next_stage_id, public.student_period_statuses.current_stage_id),
          source = 'rollover',
          updated_by = auth.uid(),
          updated_at = now();

    if next_stage_id is not null and next_stage_id <> student_rec.current_stage_id then
      stage_advanced_count := stage_advanced_count + 1;
    end if;

    returned_count := returned_count + 1;
  end loop;

  skipped_count := skipped_count + greatest(requested_count - returned_count - skipped_count, 0);

  return jsonb_build_object(
    'requested_count', requested_count,
    'returned_count', returned_count,
    'stage_advanced_count', stage_advanced_count,
    'skipped_count', skipped_count
  );
end;
$$;

revoke all on function public.rollover_return_from_attachment_for_period(uuid[], uuid, date, text) from public, anon;
grant execute on function public.rollover_return_from_attachment_for_period(uuid[], uuid, date, text) to authenticated;

-- When a prepared academic period becomes active, apply its student_period_statuses
-- snapshot onto public.students so attendance, marksheets, and portals match the new period.
create or replace function public.sync_students_on_period_activation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'active'
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    if exists (
      select 1
      from public.student_period_statuses sps
      where sps.academic_period_id = new.id
    ) then
      update public.students s
      set lifecycle_status = sps.lifecycle_status,
          academic_phase = sps.academic_phase,
          current_stage_id = coalesce(sps.current_stage_id, s.current_stage_id),
          completion_date = case
            when sps.lifecycle_status = 'completed' and s.completion_date is null then new.starts_on
            else s.completion_date
          end,
          graduation_date = case
            when sps.lifecycle_status = 'graduated' and s.graduation_date is null then new.starts_on
            else s.graduation_date
          end,
          updated_at = now()
      from public.student_period_statuses sps
      where sps.academic_period_id = new.id
        and sps.student_id = s.id
        and (
          s.lifecycle_status is distinct from sps.lifecycle_status
          or s.academic_phase is distinct from sps.academic_phase
          or (sps.current_stage_id is not null and s.current_stage_id is distinct from sps.current_stage_id)
        );
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.sync_students_on_period_activation() from public, anon, authenticated;

drop trigger if exists sync_students_on_period_activation on public.academic_periods;
create trigger sync_students_on_period_activation
after insert or update of status
on public.academic_periods
for each row
execute function public.sync_students_on_period_activation();

commit;
