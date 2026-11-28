-- Purge non-Nutrition Food Science / Food Processing (1903 / 2913) KNEC modules and placeholder papers
begin;

-- 1. Remove booking papers tied to 1903 / 2913 modules or codes
delete from public.student_knec_booking_papers bp
where bp.paper_code like '1903/%'
   or bp.paper_code like '2913/%'
   or exists (
     select 1
     from public.knec_modules m
     where m.id = bp.module_id
       and m.course_family in ('1903', '2913')
   );

-- 2. Remove now-empty bookings that belonged exclusively to purged Food Science papers
delete from public.student_knec_bookings b
where not exists (
  select 1
  from public.student_knec_booking_papers bp
  where bp.booking_id = b.id
)
and exists (
  select 1
  from public.students s
  join public.programmes p on p.id = s.programme_id
  where s.id = b.student_id
    and upper(p.code) in ('DFP', 'DFPT', 'CFP')
);

-- 3. Remove module statuses, rules, papers, and modules for course_family 1903 / 2913
delete from public.student_knec_module_statuses sms
using public.knec_modules m
where sms.module_id = m.id
  and m.course_family in ('1903', '2913');

delete from public.knec_programme_module_rules r
using public.knec_modules m
where r.module_id = m.id
  and m.course_family in ('1903', '2913');

delete from public.knec_papers p
where p.paper_code like '1903/%'
   or p.paper_code like '2913/%'
   or exists (
     select 1
     from public.knec_modules m
     where m.id = p.module_id
       and m.course_family in ('1903', '2913')
   );

delete from public.knec_modules
where course_family in ('1903', '2913');

commit;
