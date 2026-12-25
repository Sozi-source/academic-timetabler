begin;

-- ============================================================================
-- Remove repetitive "Macronutrients:" / "Micronutrients:" prefixes from
-- Principles of Human Nutrition (0915 551 02 A) sub-module titles so combined
-- weekly headings read cleanly (e.g. "5.0 Carbohydrates & 6.0 Proteins").
-- ============================================================================

update public.syllabus_sub_modules sm
set title = case sm.code
  when '5.0' then 'Carbohydrates'
  when '6.0' then 'Proteins'
  when '7.0' then 'Lipids'
  when '11.0' then 'Vitamins'
  when '12.0' then 'Minerals'
  else sm.title
end,
updated_at = now()
from public.syllabus_units su
join public.syllabus_documents sd on sd.id = su.syllabus_document_id
where sm.syllabus_unit_id = su.id
  and sd.curriculum_key = 'tvet_cdacc_nutrition_dietetics_level_5_6'
  and su.syllabus_code = '0915 551 02 A'
  and sm.code in ('5.0', '6.0', '7.0', '11.0', '12.0');

commit;
