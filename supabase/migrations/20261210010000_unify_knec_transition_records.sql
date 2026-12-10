-- Unify CHN/CND -> DHNT/DNDT Transition Student KNEC Records & Progress.
-- Additive migration: links transition student rows to their previous certificate
-- student record via `previous_student_id`, repairs Jostinah's completed CHN modules
-- across CHN/J-2964/IC/24 and DNDT/J-7086/IC/26, and reconciles shared 1905/1 & 1905/2
-- statuses across linked CHN/CND <-> DHNT/DNDT pairs.

begin;

-- 1. Optional persistent link on students pointing to prior programme record (e.g. DNDT -> CHN)
alter table public.students
  add column if not exists previous_student_id uuid references public.students(id) on delete set null;

create index if not exists students_previous_student_id_idx
  on public.students (previous_student_id)
  where previous_student_id is not null;

-- 2. Backfill previous_student_id and reconcile shared 1905/1 & 1905/2 KNEC statuses
do $$
declare
  v_dept_id uuid;
  v_m_1905_1 uuid;
  v_m_1905_2 uuid;
  v_jostinah_chn uuid;
  v_jostinah_dndt uuid;
  v_hannah_chn uuid;
  v_hannah_dndt uuid;
begin
  select id into v_dept_id
  from public.departments
  where upper(code) = 'HND'
  limit 1;

  if v_dept_id is null then
    return;
  end if;

  select id into v_m_1905_1
  from public.knec_modules
  where department_id = v_dept_id and module_code = '1905/1'
  limit 1;

  select id into v_m_1905_2
  from public.knec_modules
  where department_id = v_dept_id and module_code = '1905/2'
  limit 1;

  -- A. Deterministic backfill of previous_student_id for DHNT/DNDT -> CHN/CND pairs
  with cert_pool as (
    select
      s.id,
      s.department_id,
      upper(trim(s.admission_number)) as adm_norm,
      upper(regexp_replace(coalesce(s.kcse_index_number, ''), '\s+', '', 'g')) as kcse_norm,
      upper(regexp_replace(coalesce(s.national_id_number, ''), '\s+', '', 'g')) as nat_norm,
      (
        select string_agg(tok, ' ' order by tok)
        from (
          select distinct t as tok
          from unnest(regexp_split_to_array(
            trim(regexp_replace(upper(replace(s.full_name, '''', '')), '[^A-Z0-9\s]+', ' ', 'g')),
            '\s+'
          )) as t
          where length(t) > 0
        ) u
      ) as token_key
    from public.students s
    join public.programmes p on p.id = s.programme_id
    where s.department_id = v_dept_id
      and upper(p.code) in ('CHN', 'CND')
  ),
  trans_pool as (
    select
      s.id,
      s.department_id,
      upper(trim(s.admission_number)) as adm_norm,
      upper(regexp_replace(coalesce(s.kcse_index_number, ''), '\s+', '', 'g')) as kcse_norm,
      upper(regexp_replace(coalesce(s.national_id_number, ''), '\s+', '', 'g')) as nat_norm,
      (
        select string_agg(tok, ' ' order by tok)
        from (
          select distinct t as tok
          from unnest(regexp_split_to_array(
            trim(regexp_replace(upper(replace(s.full_name, '''', '')), '[^A-Z0-9\s]+', ' ', 'g')),
            '\s+'
          )) as t
          where length(t) > 0
        ) u
      ) as token_key
    from public.students s
    join public.programmes p on p.id = s.programme_id
    where s.department_id = v_dept_id
      and upper(p.code) in ('DHNT', 'DNDT')
      and s.previous_student_id is null
  ),
  candidate_matches as (
    select
      tp.id as trans_id,
      cp.id as cert_id,
      case
        when length(tp.kcse_norm) >= 5 and tp.kcse_norm = cp.kcse_norm then 100
        when length(tp.nat_norm) >= 5 and tp.nat_norm = cp.nat_norm
             and exists (
               select 1
               from unnest(string_to_array(tp.token_key, ' ')) t1
               join unnest(string_to_array(cp.token_key, ' ')) t2 on t1 = t2
               where length(t1) >= 3
             ) then 80
        when tp.token_key = cp.token_key
             and (length(tp.kcse_norm) < 5 or length(cp.kcse_norm) < 5 or tp.kcse_norm = cp.kcse_norm)
             then 70
        else 0
      end as score
    from trans_pool tp
    join cert_pool cp on cp.department_id = tp.department_id
  ),
  ranked as (
    select
      trans_id,
      cert_id,
      score,
      count(*) over (partition by trans_id, score) as tie_count,
      row_number() over (partition by trans_id order by score desc) as rn
    from candidate_matches
    where score >= 70
  ),
  unique_cert as (
    select
      trans_id,
      cert_id,
      count(*) over (partition by cert_id) as cert_use_count
    from ranked
    where rn = 1 and tie_count = 1
  )
  update public.students s
  set previous_student_id = uc.cert_id
  from unique_cert uc
  where s.id = uc.trans_id
    and uc.cert_use_count = 1
    and s.previous_student_id is null;

  -- Explicit verified transition links with middle-name / spelling variations
  update public.students t
  set previous_student_id = c.id
  from public.students c
  where t.department_id = v_dept_id
    and c.department_id = v_dept_id
    and t.previous_student_id is null
    and (
      (upper(t.admission_number) = 'DNDT/J-7086/IC/26' and upper(c.admission_number) = 'CHN/J-2964/IC/24')
      or (upper(t.admission_number) = 'DNDT/J-7021/IC/26' and upper(c.admission_number) = 'CHN/M-1847/IC/23')
      or (upper(t.admission_number) = 'DHNT/M-3737/IC/24' and upper(c.admission_number) = 'CHN/M-003/IC/21')
    );

  -- B. Fix Jostinah (CHN/J-2964/IC/24 -> DNDT/J-7086/IC/26):
  --    She completed both CHN KNEC modules (1905/1 & 1905/2), so CHN is 2/2 completed
  --    and DNDT inherits 1905/1 & 1905/2 completed and picks up at 2916/2 & 2916/3.
  select id into v_jostinah_chn from public.students where department_id = v_dept_id and upper(admission_number) = 'CHN/J-2964/IC/24' limit 1;
  select id into v_jostinah_dndt from public.students where department_id = v_dept_id and upper(admission_number) = 'DNDT/J-7086/IC/26' limit 1;

  if v_jostinah_chn is not null and v_m_1905_1 is not null and v_m_1905_2 is not null then
    insert into public.student_knec_module_statuses (
      student_id, module_id, department_id, status, completion_source, resit_paper_codes, notes, updated_at
    )
    values
      (v_jostinah_chn, v_m_1905_1, v_dept_id, 'completed', 'manual_override', '{}', 'Completed CHN KNEC Module I', now()),
      (v_jostinah_chn, v_m_1905_2, v_dept_id, 'completed', 'manual_override', '{}', 'Completed CHN KNEC Module II', now())
    on conflict (student_id, module_id) do update
      set status = 'completed',
          completion_source = 'manual_override',
          resit_paper_codes = '{}',
          notes = excluded.notes,
          updated_at = now();
  end if;

  if v_jostinah_dndt is not null and v_m_1905_1 is not null and v_m_1905_2 is not null then
    insert into public.student_knec_module_statuses (
      student_id, module_id, department_id, status, completion_source, resit_paper_codes, notes, updated_at
    )
    values
      (v_jostinah_dndt, v_m_1905_1, v_dept_id, 'completed', 'manual_override', '{}', 'Unified from CHN/J-2964/IC/24', now()),
      (v_jostinah_dndt, v_m_1905_2, v_dept_id, 'completed', 'manual_override', '{}', 'Unified from CHN/J-2964/IC/24', now())
    on conflict (student_id, module_id) do update
      set status = 'completed',
          completion_source = 'manual_override',
          resit_paper_codes = '{}',
          notes = excluded.notes,
          updated_at = now();
  end if;

  -- C. Sync Hannah (CHN/M-1847/IC/23 -> DNDT/J-7021/IC/26) shared 1905/1 manual_override
  select id into v_hannah_chn from public.students where department_id = v_dept_id and upper(admission_number) = 'CHN/M-1847/IC/23' limit 1;
  select id into v_hannah_dndt from public.students where department_id = v_dept_id and upper(admission_number) = 'DNDT/J-7021/IC/26' limit 1;

  if v_hannah_chn is not null and v_hannah_dndt is not null and v_m_1905_1 is not null then
    insert into public.student_knec_module_statuses (
      student_id, module_id, department_id, status, completion_source, completed_series_id, knec_index_number, resit_paper_codes, notes, updated_by, updated_at
    )
    select
      v_hannah_dndt,
      s.module_id,
      s.department_id,
      s.status,
      s.completion_source,
      s.completed_series_id,
      s.knec_index_number,
      s.resit_paper_codes,
      coalesce(s.notes, 'Unified from CHN/M-1847/IC/23'),
      s.updated_by,
      s.updated_at
    from public.student_knec_module_statuses s
    where s.student_id = v_hannah_chn
      and s.module_id = v_m_1905_1
      and s.completion_source = 'manual_override'
    on conflict (student_id, module_id) do update
      set status = excluded.status,
          completion_source = excluded.completion_source,
          completed_series_id = excluded.completed_series_id,
          resit_paper_codes = excluded.resit_paper_codes,
          notes = excluded.notes,
          updated_at = excluded.updated_at;
  end if;

  -- D. Reconcile stale "Baseline completed (omitted from Pending KNEC)" on CHN/CND records
  --    when their linked DHNT/DNDT record has explicit pending/resit/booked 1905 statuses.
  update public.student_knec_module_statuses cert_st
  set status = trans_st.status,
      completion_source = trans_st.completion_source,
      completed_series_id = trans_st.completed_series_id,
      resit_paper_codes = trans_st.resit_paper_codes,
      notes = coalesce(trans_st.notes, 'Unified from transition record'),
      updated_at = now()
  from public.students trans_s
  join public.student_knec_module_statuses trans_st
    on trans_st.student_id = trans_s.id
  where trans_s.department_id = v_dept_id
    and trans_s.previous_student_id = cert_st.student_id
    and cert_st.module_id = trans_st.module_id
    and cert_st.module_id in (v_m_1905_1, v_m_1905_2)
    and cert_st.completion_source = 'historical_import'
    and lower(coalesce(cert_st.notes, '')) like 'baseline completed%'
    and (
      trans_st.completion_source in ('manual_override', 'student_verified', 'booking_results', 'derived')
      or (
        trans_st.completion_source = 'historical_import'
        and lower(coalesce(trans_st.notes, '')) not like 'baseline completed%'
      )
    )
    and cert_st.status is distinct from trans_st.status;

  -- E. Conversely, if CHN/CND has authoritative completion (manual_override/student_verified/booking_results)
  --    and linked DHNT/DNDT is behind (historical_import/derived), sync DHNT/DNDT forward.
  update public.student_knec_module_statuses trans_st
  set status = cert_st.status,
      completion_source = cert_st.completion_source,
      completed_series_id = cert_st.completed_series_id,
      resit_paper_codes = cert_st.resit_paper_codes,
      notes = coalesce(cert_st.notes, 'Unified from certificate record'),
      updated_at = now()
  from public.students trans_s
  join public.student_knec_module_statuses cert_st
    on cert_st.student_id = trans_s.previous_student_id
  where trans_s.department_id = v_dept_id
    and trans_st.student_id = trans_s.id
    and trans_st.module_id = cert_st.module_id
    and trans_st.module_id in (v_m_1905_1, v_m_1905_2)
    and cert_st.completion_source in ('manual_override', 'student_verified', 'booking_results')
    and trans_st.completion_source in ('historical_import', 'derived')
    and trans_st.status is distinct from cert_st.status;

  -- F. Sync KNEC index number across linked pairs when one side has it and the other is null
  update public.students trans_s
  set knec_index_number = cert_s.knec_index_number
  from public.students cert_s
  where trans_s.department_id = v_dept_id
    and trans_s.previous_student_id = cert_s.id
    and nullif(trim(trans_s.knec_index_number), '') is null
    and nullif(trim(cert_s.knec_index_number), '') is not null;

  update public.students cert_s
  set knec_index_number = trans_s.knec_index_number
  from public.students trans_s
  where trans_s.department_id = v_dept_id
    and trans_s.previous_student_id = cert_s.id
    and nullif(trim(cert_s.knec_index_number), '') is null
    and nullif(trim(trans_s.knec_index_number), '') is not null;
end $$;

commit;
