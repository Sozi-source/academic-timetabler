begin;

-- ============================================================================
-- Authoritative Canonical Syllabus Engine V2
--
-- Single source of truth for regulator-approved (KNEC) curriculum content.
-- Replaces competing JSON/regex/hardcoded fallback stores with a strictly
-- normalized, multi-department-isolated hierarchy:
--   syllabus_documents -> syllabus_units -> syllabus_sub_modules
--   unit_syllabus_links (explicit FK to equivalence_group_id OR unit_id)
--
-- Course Outlines and Schemes of Work are BOTH derived deterministically
-- from syllabus_units + sub_modules + academic_period milestones + actual
-- allocation hours. Trainers consume & confirm; they never edit syllabus text.
-- ============================================================================

create table if not exists public.syllabus_documents (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  curriculum_key text not null check (length(trim(curriculum_key)) > 0),
  name text not null check (length(trim(name)) > 0),
  programme_level text not null default 'diploma'
    check (programme_level in ('artisan', 'certificate', 'diploma', 'higher_diploma', 'degree')),
  examining_body text not null default 'KNEC',
  version_number integer not null default 1 check (version_number >= 1),
  status text not null default 'active' check (status in ('draft', 'active', 'superseded', 'retired')),
  source_document text,
  equipment_inventory jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (department_id, curriculum_key, version_number)
);

create unique index if not exists syllabus_documents_one_active_per_key_idx
  on public.syllabus_documents (department_id, curriculum_key)
  where status = 'active';

create table if not exists public.syllabus_units (
  id uuid primary key default gen_random_uuid(),
  syllabus_document_id uuid not null references public.syllabus_documents(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete restrict,
  syllabus_code text not null check (length(trim(syllabus_code)) > 0),
  module_number integer not null check (module_number between 1 and 6),
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  general_objectives jsonb not null default '[]'::jsonb,
  nominal_hours integer not null default 0 check (nominal_hours >= 0),
  theory_hours integer not null default 0 check (theory_hours >= 0),
  practical_hours integer not null default 0 check (practical_hours >= 0),
  suggested_resources jsonb not null default '[]'::jsonb,
  suggested_activities jsonb not null default '[]'::jsonb,
  suggested_evaluation_methods jsonb not null default '[]'::jsonb,
  source_page_start integer,
  source_page_end integer,
  missing_pages integer[] not null default '{}'::integer[],
  ocr_pages integer[] not null default '{}'::integer[],
  source_status text not null default 'complete'
    check (source_status in ('complete', 'incomplete_source', 'ocr_verify_required', 'pending_syllabus_source')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (syllabus_document_id, syllabus_code)
);

create index if not exists syllabus_units_department_idx
  on public.syllabus_units (department_id, module_number, syllabus_code);

create table if not exists public.syllabus_sub_modules (
  id uuid primary key default gen_random_uuid(),
  syllabus_unit_id uuid not null references public.syllabus_units(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete restrict,
  sequence integer not null check (sequence >= 1),
  code text not null check (length(trim(code)) > 0),
  title text not null check (length(trim(title)) > 0),
  theory_hours integer not null default 0 check (theory_hours >= 0),
  practical_hours integer not null default 0 check (practical_hours >= 0),
  total_hours integer not null default 0 check (total_hours >= 0),
  competence text not null default '',
  theory_objectives jsonb not null default '[]'::jsonb,
  theory_content jsonb not null default '[]'::jsonb,
  practical_objectives jsonb not null default '[]'::jsonb,
  practical_content jsonb not null default '[]'::jsonb,
  summary_content_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (syllabus_unit_id, code)
);

create index if not exists syllabus_sub_modules_unit_seq_idx
  on public.syllabus_sub_modules (syllabus_unit_id, sequence);

-- Explicit, zero-guesswork link table binding either an HOD-approved
-- unit_equivalence_group (shared across Certificate & Diploma cohorts) or an
-- individual unit_id directly to its authoritative syllabus_unit.
-- Optional sub_module_codes supports split KNEC units such as:
--   8.1.0 Physical Science -> Chemistry (8.1.01..8.1.21) vs Physics (8.1.22..8.1.32)
--   35.3.0 Communicable & NCD -> Communicable (35.3.01,35.3.04) vs NCD (35.3.02..35.3.04)
create table if not exists public.unit_syllabus_links (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  syllabus_unit_id uuid not null references public.syllabus_units(id) on delete restrict,
  equivalence_group_id uuid references public.unit_equivalence_groups(id) on delete cascade,
  unit_id uuid references public.units(id) on delete cascade,
  sub_module_codes text[],
  status text not null default 'approved' check (status in ('approved', 'review_required', 'retired')),
  notes text,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unit_syllabus_links_target_xor_check check (
    (equivalence_group_id is not null and unit_id is null)
    or (equivalence_group_id is null and unit_id is not null)
  )
);

create unique index if not exists unit_syllabus_links_one_active_group_idx
  on public.unit_syllabus_links (equivalence_group_id)
  where equivalence_group_id is not null and status <> 'retired';

create unique index if not exists unit_syllabus_links_one_active_unit_idx
  on public.unit_syllabus_links (unit_id)
  where unit_id is not null and status <> 'retired';

create index if not exists unit_syllabus_links_syllabus_idx
  on public.unit_syllabus_links (syllabus_unit_id, status);

-- Bind submitted Record of Work entries deterministically to the canonical
-- syllabus unit and scheme session key derived from that syllabus.
alter table public.record_of_work_entries
  add column if not exists syllabus_unit_id uuid references public.syllabus_units(id) on delete set null,
  add column if not exists scheme_row_key text;

create index if not exists record_of_work_entries_syllabus_idx
  on public.record_of_work_entries (syllabus_unit_id, week_number, session_number);

-- Enable RLS across all new tables with multi-department isolation
alter table public.syllabus_documents enable row level security;
alter table public.syllabus_units enable row level security;
alter table public.syllabus_sub_modules enable row level security;
alter table public.unit_syllabus_links enable row level security;

-- Read access scoped to user's department(s)
drop policy if exists syllabus_documents_select on public.syllabus_documents;
create policy syllabus_documents_select on public.syllabus_documents
  for select to authenticated
  using (public.current_user_can_access_department(department_id));

drop policy if exists syllabus_units_select on public.syllabus_units;
create policy syllabus_units_select on public.syllabus_units
  for select to authenticated
  using (public.current_user_can_access_department(department_id));

drop policy if exists syllabus_sub_modules_select on public.syllabus_sub_modules;
create policy syllabus_sub_modules_select on public.syllabus_sub_modules
  for select to authenticated
  using (public.current_user_can_access_department(department_id));

drop policy if exists unit_syllabus_links_select on public.unit_syllabus_links;
create policy unit_syllabus_links_select on public.unit_syllabus_links
  for select to authenticated
  using (public.current_user_can_access_department(department_id));

-- Write access strictly HOD / department manager
drop policy if exists syllabus_documents_manage on public.syllabus_documents;
create policy syllabus_documents_manage on public.syllabus_documents
  for all to authenticated
  using (public.current_user_can_manage_department(department_id))
  with check (public.current_user_can_manage_department(department_id));

drop policy if exists syllabus_units_manage on public.syllabus_units;
create policy syllabus_units_manage on public.syllabus_units
  for all to authenticated
  using (public.current_user_can_manage_department(department_id))
  with check (public.current_user_can_manage_department(department_id));

drop policy if exists syllabus_sub_modules_manage on public.syllabus_sub_modules;
create policy syllabus_sub_modules_manage on public.syllabus_sub_modules
  for all to authenticated
  using (public.current_user_can_manage_department(department_id))
  with check (public.current_user_can_manage_department(department_id));

drop policy if exists unit_syllabus_links_manage on public.unit_syllabus_links;
create policy unit_syllabus_links_manage on public.unit_syllabus_links
  for all to authenticated
  using (public.current_user_can_manage_department(department_id))
  with check (public.current_user_can_manage_department(department_id));

grant select on
  public.syllabus_documents,
  public.syllabus_units,
  public.syllabus_sub_modules,
  public.unit_syllabus_links
to authenticated;

grant insert, update, delete on
  public.syllabus_documents,
  public.syllabus_units,
  public.syllabus_sub_modules,
  public.unit_syllabus_links
to authenticated;

comment on table public.syllabus_documents is
  'Versioned regulator-approved curriculum documents (e.g. KNEC Diploma in Nutrition & Dietetics). Single source of truth for Course Outlines, Schemes of Work, and Records of Work.';
comment on table public.syllabus_units is
  'Verbatim module units from a canonical syllabus document with exact T/P/Total hours, general objectives, suggested resources/activities/evaluation methods, and source completeness tracking.';
comment on table public.syllabus_sub_modules is
  'Verbatim sub-module units (e.g. 3.1.01) holding exact T/P hours, competence (C), theory objectives (T0) & content (T1..Tn), and practical objectives (P0) & content (P1..Pn).';
comment on table public.unit_syllabus_links is
  'Explicit deterministic link mapping an HOD-approved unit_equivalence_group or standalone unit_id to its authoritative syllabus_unit (with optional sub_module_codes slice for split KNEC units).';

commit;
