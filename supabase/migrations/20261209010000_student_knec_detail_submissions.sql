-- Student KNEC Details & Sitting History Submissions (HOD Verification & Approval Workflow)
-- Additive migration: preserves all existing KNEC tables and records.

begin;

-- 1. Allow 'student_verified' as a completion source on student_knec_module_statuses
alter table public.student_knec_module_statuses
  drop constraint if exists student_knec_module_statuses_completion_source_check;

alter table public.student_knec_module_statuses
  add constraint student_knec_module_statuses_completion_source_check
  check (completion_source in ('historical_import', 'booking_results', 'manual_override', 'derived', 'student_verified'));

-- 2. Student-submitted KNEC sitting / index / failed-paper update requests awaiting HOD approval
create table if not exists public.student_knec_detail_submissions (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  module_id uuid not null references public.knec_modules(id) on delete cascade,
  series_id uuid references public.knec_exam_series(id) on delete set null,
  series_month text not null check (series_month in ('March', 'July', 'November')),
  series_year integer not null check (series_year between 2015 and 2100),
  knec_index_number text not null,
  sitting_outcome text not null default 'passed'
    check (sitting_outcome in ('passed', 'referred', 'awaiting_results')),
  failed_paper_codes text[] not null default '{}',
  student_notes text,
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected')),
  review_notes text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists student_knec_detail_submissions_pending_uniq
  on public.student_knec_detail_submissions (student_id, module_id, series_year, series_month)
  where approval_status = 'pending';

create index if not exists student_knec_detail_submissions_dept_status_idx
  on public.student_knec_detail_submissions (department_id, approval_status, submitted_at desc);

create index if not exists student_knec_detail_submissions_student_idx
  on public.student_knec_detail_submissions (student_id, submitted_at desc);

alter table public.student_knec_detail_submissions enable row level security;
revoke all on table public.student_knec_detail_submissions from anon, authenticated;
grant select, insert, update, delete on table public.student_knec_detail_submissions to authenticated;

drop policy if exists student_knec_detail_submissions_read on public.student_knec_detail_submissions;
create policy student_knec_detail_submissions_read on public.student_knec_detail_submissions
  for select to authenticated
  using (public.current_user_can_access_department(department_id));

drop policy if exists student_knec_detail_submissions_manage on public.student_knec_detail_submissions;
create policy student_knec_detail_submissions_manage on public.student_knec_detail_submissions
  for all to authenticated
  using (public.current_user_can_manage_department(department_id))
  with check (public.current_user_can_manage_department(department_id));

commit;
