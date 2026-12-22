-- Reactivate DND 2105 (Diet therapy II) and DND 2106 (Principles of Food Processing
-- and Preservation) shared allocations for JAN-APR-27.
-- Both allocations were auto-retired on 2026-11-26 as "covered by shared class",
-- while their DNDT JAN 27 partner allocations (DNDT 1104, DNDT 1106) were archived,
-- leaving neither DND JAN/MAR 26 nor DNDT JAN 27 scheduled for either unit.

begin;

do $$
declare
  v_period_id uuid;
  v_count integer;
begin
  select id
  into v_period_id
  from public.academic_periods
  where code = 'JAN-APR-27'
  limit 1;

  if v_period_id is null then
    return;
  end if;

  update public.teaching_allocations
  set
    status = 'active',
    is_timetable_enabled = true,
    notes = left(concat_ws(
      E'\n',
      nullif(trim(notes), ''),
      'Reactivated 2026-12-22: partner DNDT allocations were archived so neither cohort had scheduled sessions for this shared class.'
    ), 1500),
    updated_at = now()
  where academic_period_id = v_period_id
    and id in (
      '8c150fb1-54d8-42fa-b0cb-621e84d3da73'::uuid, -- DND 2105 Diet therapy II (Milkah Wambui Kinuthia)
      '61b91406-9f97-43c4-9875-1f7ba1656c0b'::uuid  -- DND 2106 Food Processing & Preservation (Martin Wang'ombe Wanjohi)
    )
    and status = 'suspended';

  get diagnostics v_count = row_count;
  raise notice 'Reactivated % shared allocation(s) on JAN-APR-27', v_count;
end $$;

commit;
