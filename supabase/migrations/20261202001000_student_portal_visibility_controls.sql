-- Department-scoped Student Portal visibility & permission controls.
-- Allows HODs / System Admins to toggle Student Portal pages and dashboard widgets
-- (e.g. hiding Class Attendance or non-urgent sections during KNEC registration).

begin;

create table if not exists public.student_portal_feature_controls (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  feature_key text not null,
  is_enabled boolean not null default true,
  updated_by uuid null references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint student_portal_feature_controls_unique unique (department_id, feature_key)
);

create index if not exists student_portal_feature_controls_dept_idx
  on public.student_portal_feature_controls (department_id);

alter table public.student_portal_feature_controls enable row level security;

revoke all on table public.student_portal_feature_controls from public, anon;
grant select, insert, update, delete on table public.student_portal_feature_controls to authenticated, service_role;

drop policy if exists "HOD and admin can read student portal controls" on public.student_portal_feature_controls;
create policy "HOD and admin can read student portal controls"
  on public.student_portal_feature_controls
  for select
  to authenticated
  using (
    public.current_user_has_role(array['hod', 'system_admin']::public.app_role[])
    and department_id = (
      select p.active_department_id
      from public.profiles p
      where p.id = auth.uid() and p.is_active
      limit 1
    )
  );

drop policy if exists "HOD and admin can insert student portal controls" on public.student_portal_feature_controls;
create policy "HOD and admin can insert student portal controls"
  on public.student_portal_feature_controls
  for insert
  to authenticated
  with check (
    public.current_user_has_role(array['hod', 'system_admin']::public.app_role[])
    and department_id = (
      select p.active_department_id
      from public.profiles p
      where p.id = auth.uid() and p.is_active
      limit 1
    )
  );

drop policy if exists "HOD and admin can update student portal controls" on public.student_portal_feature_controls;
create policy "HOD and admin can update student portal controls"
  on public.student_portal_feature_controls
  for update
  to authenticated
  using (
    public.current_user_has_role(array['hod', 'system_admin']::public.app_role[])
    and department_id = (
      select p.active_department_id
      from public.profiles p
      where p.id = auth.uid() and p.is_active
      limit 1
    )
  )
  with check (
    public.current_user_has_role(array['hod', 'system_admin']::public.app_role[])
    and department_id = (
      select p.active_department_id
      from public.profiles p
      where p.id = auth.uid() and p.is_active
      limit 1
    )
  );

notify pgrst, 'reload schema';

commit;
