-- ============================================================
-- Migration: Align CND, DND, DNDT, DHN, and CHN unit codes and
--            names to match ACA-Units Master.xlsx
-- ============================================================

do $$
declare
  v_unit record;
begin
  for v_unit in
    select * from (values
      ('CHN', 'CCU 1110', 'CCU 1110', 'Life Skill'),
      ('CHN', 'CHN 1101', 'CHN 1101', 'Nutrition Physical Science I (Chemistry)'),
      ('CHN', 'CHN 1301', 'CHN 1301', 'Diet Therapy Theory'),
      ('CHN', 'CHN 1304', 'CHN 1304', 'Introduction to the nutrition care process'),
      ('CHN', 'CHN 2201', 'CHN 2201', 'Introduction to behavioral science'),
      ('CHN', 'CHN 2203', 'CHN 2203', 'Food production for invalids and convalescents'),
      ('CHN', 'CHN 2204', 'CHN 2204', 'Nutrition in the Lifecycle'),
      ('CHN', 'CHN 2205', 'CHN 2205', 'Maternal and Child Health Nutrition'),
      ('CHN', 'CHN 2206', 'CHN 2206', 'Trade project'),
      ('CHN', 'CHN 2207', 'CHN 2207', 'Introduction to Nutrition Assessment & Surveillance'),
      ('CHN', 'CHN 2302', 'CHN 2302', 'Nutrition anthropology'),
      ('CHN', 'CHN 2304', 'CHN 2304', 'Nutrition in emergencies'),
      ('CHN', 'CHN 2305', 'CHN 2305', 'Community diagnosis and mobilization'),
      ('CHN', 'CHN 2306', 'CHN 2306', 'Demonstration techniques'),
      ('CHN', 'CHN 2307', 'CHN 2307', 'Nutrition in HIV/AIDs'),
      ('CND', 'CND 1106', 'CND 1106', 'Physical sciences I (Chemistry)'),
      ('CND', 'CND 1202', 'CND 1202', 'Diet Therapy'),
      ('CND', 'CND 1204', 'CND 1204', 'Physical Science II (Physics)'),
      ('CND', 'CND 1206', 'CND 1206', 'Nutrition Care Process'),
      ('CND', 'CND 1303', 'CND 1303', 'Maternal and Child Health Nutrition'),
      ('CND', 'CND 1305', 'CND 1305', 'Nutrition in HIV/AIDs'),
      ('CND', 'CND 2102', 'CND 2102', 'Life Skill'),
      ('CND', 'CND 2201', 'CND 2201', 'Clinical Attachment'),
      ('CND', 'CND 2302', 'CND 2302', 'Nutrition Assessment & Surveillance'),
      ('DHN', 'DHN 1101', 'DHN 1101', 'Nutrition Physical Sciences I (Chemistry)'),
      ('DHN', 'DHN 1103', 'DHN 1103', 'Introduction to nutrition and dietetics'),
      ('DHN', 'DHN 1205', 'DHN 1205', 'Nutrition in HIV and Aids'),
      ('DHN', 'DHN 1208', 'DHN 1208', 'Nutrition Physical Sciences II (Physics)'),
      ('DHN', 'DHN 1305', 'DHN 1305', 'Food production for invalids and convalescent'),
      ('DHN', 'DHN 2101', 'DHN 2101', 'Industrial attachment 1 (Clinical setting)'),
      ('DHN', 'DHN 2201', 'DHN 2201', 'Introduction to microbiology'),
      ('DHN', 'DHN 2202', 'DHN 2202', 'Introduction to biostatistics'),
      ('DHN', 'DHN 2204', 'DHN 2204', 'Principles of food processing and preservation'),
      ('DHN', 'DHN 2205', 'DHN 2205', 'Diet therapy II'),
      ('DHN', 'DHN 2207', 'DHN 2207', 'Introduction to primary health care'),
      ('DHN', 'DHN 2302', 'DHN 2302', 'Nutrition in the lifespan'),
      ('DHN', 'DHN 2303', 'DHN 2303', 'Non- communicable disease'),
      ('DHN', 'DHN 2305', 'DHN 2305', 'Principles of nutrition and behaviour'),
      ('DHN', 'DHN 3104', 'DHN 3104', 'Diet therapy III Theory'),
      ('DHN', 'DHN 3106', 'DHN 3106', 'Nutrition Assessment & Surveillance'),
      ('DHN', 'DHN 3206', 'DHN 3207', 'Community Partnership Skills'),
      ('DND', 'DND 105', 'DND 1101', 'Communication Skills'),
      ('DND', 'DND 1106', 'DND 1106', 'Physical Sciences I (Chemistry)'),
      ('DND', 'DND 1204', 'DND 1204', 'Physical Sciences II (Physics)'),
      ('DND', 'DND 1206', 'DND 1206', 'Nutrition Care Process'),
      ('DND', 'DND 1304', 'DND 1304', 'Food Production for Invalids and Convalescent'),
      ('DND', 'DND 1305', 'DND 1305', 'Nutrition in HIV and Aids'),
      ('DND', 'DND 2105', 'DND 2105', 'Diet therapy II'),
      ('DND', 'DND 2201', 'DND 2201', 'Clinical Attachment I'),
      ('DND', 'DND 2302', 'DND 2302', 'Nutrition Assessment & Surveillance'),
      ('DND', 'DND 3206', 'DND 3206', 'Trade Project & Business Plan'),
      ('DND', 'DND 3301', 'DND 3301', 'Clinical Attachment II'),
      ('DNDT', 'DNDT 1102', 'DNDT 1102', 'Introduction To Biostatistics'),
      ('DNDT', 'DNDT 1103', 'DNDT 1103', 'Introduction To Microbiology'),
      ('DNDT', 'DNDT 1202', 'DNDT 1202', 'Principles of Nutrition and Behavior'),
      ('DNDT', 'DNDT 1301', 'DNDT 1301', 'Nutrition Education & Counseling'),
      ('DNDT', 'DNDT 1302', 'DNDT 1302', 'Food Microbiology & Parasitology'),
      ('DNDT', 'DNDT 1304', 'DNDT 1304', 'Industrial Organization & Management'),
      ('DNDT', 'DNDT 1306', 'DNDT 1306', 'Product Development, Marketing &Sales'),
      ('DNDT', 'DNDT 2101', 'DNDT 2101', 'Industrial Attachment')
    ) as m(prog_code, old_code, new_code, new_name)
  loop
    update public.units u
    set
      code = v_unit.new_code,
      name = v_unit.new_name
    from public.programmes p
    where u.programme_id = p.id
      and upper(trim(p.code)) = v_unit.prog_code
      and upper(trim(u.code)) in (upper(trim(v_unit.old_code)), upper(trim(v_unit.new_code)));
  end loop;
end $$;
