-- Allow National ID numbers with more than 8 digits (e.g. 9+ digit newer IDs / Maisha Namba)
-- Replaces the legacy 7-8 digit check constraint on public.students.

begin;

alter table public.students
  drop constraint if exists students_national_id_format_check,
  add constraint students_national_id_format_check
    check (
      national_id_number is null
      or trim(national_id_number) = ''
      or trim(national_id_number) ~ '^[0-9]{7,30}$'
    );

commit;
