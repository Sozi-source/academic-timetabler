-- ============================================================
-- Migration: Replace matched system trainer staff numbers and
--            full names with PN numbers from Lecturer's list.xlsx,
--            and import remaining Department 209 (HND) lecturers.
-- ============================================================

do $$
declare
  v_hnd_dept_id uuid;
  v_rec record;
begin
  -- 1. Update matched existing trainers in-place (preserving id,
  --    profile_id, department_id, allocations, and marks)
  for v_rec in
    select * from (values
      ('61ae2fd2-752c-40fd-86b7-871e33689fbb'::uuid, 'ICM/PN214', 'Milkah Wambui Kinuthia'),
      ('8ad53c6f-dfe7-4dbd-a8c8-4703c9491891'::uuid, 'ICM/PN267', 'Sharon Cherotich'),
      ('a4e6c9ab-95d1-4dc8-8104-dd2b46d581e7'::uuid, 'ICM/PT024', 'Gerald Njau Kariuki'),
      ('79c4dd6f-3924-4f41-b98c-dc04cc735a2e'::uuid, 'ICM/PN164', 'Derrick Kibaso Okinda'),
      ('eba2b014-6d86-4ab2-b25c-35ed49e6efdb'::uuid, 'ICM/PN239', 'Fiona Kwamboka Obunga'),
      ('1bd69eb4-79a8-4a26-8915-6258987d7272'::uuid, 'ICM/PN079', 'Mary Mumbi Kaganjo'),
      ('65b203c4-e881-4767-81bb-883a229841d4'::uuid, 'ICM/PN138', 'Maureen Ayuma Akoswa'),
      ('0988d3c3-711c-4d65-8443-4193d4c8f1e1'::uuid, 'ICM/PT025', 'Elias Kirimi Kimathi'),
      ('e64cabf1-2cc6-4f51-9621-cb20c861db12'::uuid, 'ICM/PN194', 'Martin Wang''ombe Wanjohi'),
      ('32913741-e4b2-4e81-bbd8-ed5876599ff8'::uuid, 'ICM/PN134', 'Andrew Muthumbi Mungai'),
      ('9e21a716-d8a3-47ee-b8bd-3f15a8201260'::uuid, 'ICM/PN199', 'Brian Ondieki Obadiah'),
      ('a22f60b5-c2bd-498b-89d2-3c35b5c5c125'::uuid, 'ICM/PN062', 'Wilfred Osozi'),
      ('d0e0da83-3bfd-4a83-8a96-88061e261045'::uuid, 'ICM/PN069', 'Elijah Mugambi Kaimba'),
      ('356c854d-4133-47aa-956f-2c40c1facac3'::uuid, 'ICM/PN100', 'Patrick Kinyumu Ngali'),
      ('f9600947-6018-4259-9ad7-d2a78fa69f8b'::uuid, 'ICM/PN255', 'George Kahuria Waithira'),
      ('7833ef32-6163-4184-a00b-9ddc10f1933a'::uuid, 'ICM/PN155', 'Victor Kariuki Kimotho'),
      ('f6f0fa53-0b21-4fec-a70a-4541fb942297'::uuid, 'ICM/PN088', 'Jane Oricho Osoo'),
      ('2b2ec0f0-69e7-4f72-a618-154a34bbb8ba'::uuid, 'ICM/PT022', 'Kiplangat Kiplangat Evans'),
      ('456c82dd-575f-4c4e-80cf-6394df961155'::uuid, 'ICM/DSR018', 'Marvin Mutugi Micheni'),
      ('b8b1ba52-c2e4-470a-9abb-7affb80401aa'::uuid, 'ICM/PN186', 'Hannah Wanjiru Kahoro'),
      ('f74ee3ca-855c-413c-958c-53f0127c9610'::uuid, 'ICM/PN264', 'Lilian Wairimu Njeri'),
      ('8e537e9b-eb0a-4fcf-a93e-7c467bf37032'::uuid, 'ICM/PN053', 'Luke Muthambi Kithuka'),
      ('bd37b8e0-b420-4a25-bc76-002578a25104'::uuid, 'ICM/PN172', 'Ezra Odongo Odhiambo'),
      ('402bf972-dc4e-4958-b10a-e17d2a8da12a'::uuid, 'ICM/PN035', 'Silphana Mutindi Mutunga'),
      ('76515ff4-d543-4c2f-9b4a-436180daa7e2'::uuid, 'ICM/PN118', 'Bii Patrick Kipng''eno')
    ) as m(trainer_id, new_staff_number, new_full_name)
  loop
    update public.trainers
    set
      staff_number = v_rec.new_staff_number,
      full_name = v_rec.new_full_name
    where id = v_rec.trainer_id;
  end loop;

  -- 2. Insert remaining Department 209 (HND) lecturers
  select id into v_hnd_dept_id
  from public.departments
  where upper(trim(code)) = 'HND'
    and is_active = true
  limit 1;

  if v_hnd_dept_id is not null then
    insert into public.trainers (department_id, staff_number, full_name)
    select v_hnd_dept_id, v.staff_number, v.full_name
    from (values
      ('ICM/PN165', 'Jane Waithera Kamau'),
      ('ICM/PN248', 'Hedina Dorsilla Ojwang')
    ) as v(staff_number, full_name)
    where not exists (
      select 1
      from public.trainers existing
      where lower(trim(existing.staff_number)) = lower(trim(v.staff_number))
    );
  end if;
end $$;
