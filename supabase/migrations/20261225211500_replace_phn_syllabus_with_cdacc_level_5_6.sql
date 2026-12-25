begin;

-- ============================================================================
-- Replace Principles of Human Nutrition active syllabus link with the
-- comprehensive TVET CDACC Level 5/6 curriculum (2025, 80 Hours).
--
-- Source documents (identical content across Level 5 & Level 6):
--   - Level 6: MODULARIZED NUTRITION & DIETETICS LEVEL 6 CURRICULUM-REVISED- SILA.pdf
--              (pp. 24-27) & FINAL OS (pp. 22-25) [ISCED: 0915 551 02 A]
--   - Level 5: Curriculum.pdf (pp. 25-28) & Occupational Standard.pdf (pp. 37-40)
--              [ISCED: 0915 454 02 A | TVET CDACC: MED/CU/NUD/CC/01/5/MA]
--
-- Preserves KNEC 20.1.0 in syllabus_units for audit/history; retires only the
-- active unit_syllabus_links row for equivalence group 'principles of human nutrition'
-- and points it to the new TVET CDACC 0915 551 02 A unit.
-- ============================================================================

do $$
declare
  v_dept_id uuid;
  v_doc_id uuid;
  v_unit_id uuid;
  v_group_id uuid;
  v_existing_link_id uuid;
  v_existing_syl_unit_id uuid;
begin
  select id into v_dept_id
  from public.departments
  where code = 'HND'
  limit 1;

  if v_dept_id is null then
    raise notice 'HND department not found; skipping TVET CDACC PHN syllabus seed.';
    return;
  end if;

  -- 1. Upsert TVET CDACC Level 5/6 syllabus document
  insert into public.syllabus_documents (
    department_id,
    curriculum_key,
    name,
    programme_level,
    examining_body,
    version_number,
    status,
    source_document,
    equipment_inventory,
    updated_at
  )
  values (
    v_dept_id,
    'tvet_cdacc_nutrition_dietetics_level_5_6',
    'Nutrition and Dietetics Level 5/6 (TVET CDACC 2025)',
    'diploma',
    'TVET CDACC',
    1,
    'active',
    'Curriculum/Nutrition and Dietetics Level 6/MODULARIZED NUTRITION & DIETETICS LEVEL 6 CURRICULUM-REVISED- SILA.pdf (pp. 24-27) & FINAL OS (pp. 22-25); Curriculum/Nutrition Level 5/Curriculum.pdf (pp. 25-28) & Occupational Standard.pdf (pp. 37-40)',
    jsonb_build_object(
      'materials_for_25_trainees', jsonb_build_array(
        jsonb_build_object('item', 'Flip charts', 'quantity', '-', 'ratio', '-'),
        jsonb_build_object('item', 'Whiteboard marker', 'quantity', '-', 'ratio', '-'),
        jsonb_build_object('item', 'Assorted Food models', 'quantity', '5', 'ratio', '1:5'),
        jsonb_build_object('item', 'Food samples', 'quantity', '5', 'ratio', '1:5')
      ),
      'tools_and_equipment', jsonb_build_array(
        jsonb_build_object('item', 'White board', 'quantity', '1', 'ratio', '1:25'),
        jsonb_build_object('item', 'Laptop', 'quantity', '1', 'ratio', '1:25'),
        jsonb_build_object('item', 'Projector', 'quantity', '1', 'ratio', '1:25'),
        jsonb_build_object('item', 'Storage containers', 'quantity', '5', 'ratio', '1:5')
      ),
      'ppe', jsonb_build_array(
        jsonb_build_object('item', 'Dust coat', 'quantity', '25', 'ratio', '1:1'),
        jsonb_build_object('item', 'Closed shoes', 'quantity', '25', 'ratio', '1:1'),
        jsonb_build_object('item', 'Gloves', 'quantity', '25', 'ratio', '1:1')
      )
    ),
    now()
  )
  on conflict (department_id, curriculum_key, version_number)
  do update set
    name = excluded.name,
    programme_level = excluded.programme_level,
    examining_body = excluded.examining_body,
    status = excluded.status,
    source_document = excluded.source_document,
    equipment_inventory = excluded.equipment_inventory,
    updated_at = now()
  returning id into v_doc_id;

  -- 2. Upsert Principles of Human Nutrition (0915 551 02 A / Level 5: 0915 454 02 A | MED/CU/NUD/CC/01/5/MA)
  insert into public.syllabus_units (
    syllabus_document_id,
    department_id,
    syllabus_code,
    module_number,
    title,
    description,
    general_objectives,
    nominal_hours,
    theory_hours,
    practical_hours,
    suggested_resources,
    suggested_activities,
    suggested_evaluation_methods,
    source_page_start,
    source_page_end,
    missing_pages,
    ocr_pages,
    source_status,
    updated_at
  )
  values (
    v_doc_id,
    v_dept_id,
    '0915 551 02 A',
    1,
    'Principles of Human Nutrition',
    'This unit describes competencies required to apply principles of human nutrition. It includes applying knowledge of nutrition, applying knowledge of macronutrients and micronutrients, and applying knowledge of socio-cultural and behavioural perspectives in nutrition. (Integrates orientation to the field of nutrition and dietetics; equivalent to TVET CDACC Level 5: 0915 454 02 A / MED/CU/NUD/CC/01/5/MA, 80 Hours.)',
    jsonb_build_array(
      'Apply knowledge of nutrition',
      'Apply knowledge of macronutrients',
      'Apply knowledge of micronutrients',
      'Apply knowledge of socio-cultural and behavioral perspectives in nutrition'
    ),
    80,
    0,
    0,
    jsonb_build_array(
      'Flip charts',
      'Whiteboard marker',
      'Assorted Food models (5; ratio 1:5)',
      'Food samples (5; ratio 1:5)',
      'White board (1; ratio 1:25)',
      'Laptop (1; ratio 1:25)',
      'Projector (1; ratio 1:25)',
      'Storage containers (5; ratio 1:5)',
      'PPE: Dust coat (25; ratio 1:1)',
      'PPE: Closed shoes (25; ratio 1:1)',
      'PPE: Gloves (25; ratio 1:1)',
      'Reference: Kenya National Clinical Nutrition and Dietetic Reference Manual',
      'Reference: United Nations Children''s Fund (UNICEF) Food-based Dietary Guidelines',
      'Reference: Integrated Management of Acute Malnutrition (IMAM) Guideline',
      'Reference: Kenya Demographic and Health Survey (KDHS)'
    ),
    jsonb_build_array(
      'Demonstration',
      'Practical',
      'Discussions',
      'Direct instruction',
      'Role play'
    ),
    jsonb_build_array(
      'Practical',
      'Portfolio of Evidence',
      'Written assessment',
      'Oral assessment',
      'Third party report'
    ),
    24,
    27,
    '{}'::integer[],
    '{}'::integer[],
    'complete',
    now()
  )
  on conflict (syllabus_document_id, syllabus_code)
  do update set
    module_number = excluded.module_number,
    title = excluded.title,
    description = excluded.description,
    general_objectives = excluded.general_objectives,
    nominal_hours = excluded.nominal_hours,
    theory_hours = excluded.theory_hours,
    practical_hours = excluded.practical_hours,
    suggested_resources = excluded.suggested_resources,
    suggested_activities = excluded.suggested_activities,
    suggested_evaluation_methods = excluded.suggested_evaluation_methods,
    source_page_start = excluded.source_page_start,
    source_page_end = excluded.source_page_end,
    missing_pages = excluded.missing_pages,
    ocr_pages = excluded.ocr_pages,
    source_status = excluded.source_status,
    updated_at = now()
  returning id into v_unit_id;

  -- 3. Replace the 4 verbatim TVET CDACC Learning Outcomes idempotently
  delete from public.syllabus_sub_modules
  where syllabus_unit_id = v_unit_id;

  insert into public.syllabus_sub_modules (
    syllabus_unit_id,
    department_id,
    sequence,
    code,
    title,
    theory_hours,
    practical_hours,
    total_hours,
    competence,
    theory_objectives,
    theory_content,
    practical_objectives,
    practical_content,
    summary_content_items
  )
  values
    (
      v_unit_id,
      v_dept_id,
      1,
      'LO1',
      'Apply knowledge of nutrition',
      0,
      0,
      10,
      'Apply basic nutritional concepts, carry out orientation to the field of nutrition and dietetics, and outline roles of the nutrition care team.',
      jsonb_build_array(
        'Basic nutritional concepts are applied as per Kenya National Clinical Nutrition and Dietetic Reference Manual',
        'Orientation to the field of nutrition and dietetics is carried out as per work procedure',
        'Roles of the nutrition care team are outlined as per work procedure'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'code', '1.1',
          'heading', 'Basic nutritional concepts',
          'details', jsonb_build_array(
            '1.1.1 Definition of terms: Nutrition',
            'Nutrients',
            'Macronutrients',
            'Micronutrients',
            'Balanced diet',
            'Malnutrition',
            'Food',
            'Dietetics',
            'Nutrition status',
            'Nutritionist',
            'Dietician'
          )
        ),
        jsonb_build_object(
          'code', '1.2',
          'heading', 'Orientation to the field of nutrition and dietetics',
          'details', jsonb_build_array(
            '1.2.1 History of nutrition and dietetics',
            '1.2.2 Importance of studying nutrition',
            '1.2.3 Career pathways in nutrition and dietetics'
          )
        ),
        jsonb_build_object(
          'code', '1.3',
          'heading', 'Roles of the nutrition care team',
          'details', jsonb_build_array(
            '1.3.1 Nutritionist',
            '1.3.2 Dietician',
            '1.3.3 Pharmacist',
            '1.3.4 Nurse'
          )
        )
      ),
      '[]'::jsonb,
      '[]'::jsonb,
      jsonb_build_array(
        '1.1 Basic nutritional concepts (Definition of terms: Nutrition, Nutrients, Macronutrients, Micronutrients, Balanced diet, Malnutrition, Food, Dietetics, Nutrition status, Nutritionist, Dietician)',
        '1.2 Orientation to the field of nutrition and dietetics (History of nutrition and dietetics; Importance of studying nutrition; Career pathways in nutrition and dietetics)',
        '1.3 Roles of the nutrition care team (Nutritionist, Dietician, Pharmacist, Nurse)'
      )
    ),
    (
      v_unit_id,
      v_dept_id,
      2,
      'LO2',
      'Apply knowledge of macronutrients',
      0,
      0,
      20,
      'Classify macronutrients, identify organic food sources, describe functions, digestion, energy metabolism, and macronutrient deficiencies.',
      jsonb_build_array(
        'Classes of macronutrients are identified as per United Nations Children''s Fund (UNICEF) Food based dietary guideline',
        'Organic food sources for specific categories of macronutrients are identified as per UNICEF Food-based dietary guideline',
        'Functions of macronutrients are identified as per Kenya National Clinical Nutrition and Dietetic Reference Manual',
        'Digestion of macronutrients is described as per Kenya National Clinical Nutrition and Dietetic Reference Manual',
        'Energy metabolism of macronutrients is determined as per Kenya National Clinical Nutrition and Dietetic Reference Manual',
        'Macronutrients deficiencies are described as per Integrated Management of Acute Malnutrition (IMAM) guideline'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'code', '2.1',
          'heading', 'Classes of macronutrients',
          'details', jsonb_build_array('2.1.1 Carbohydrates', '2.1.2 Proteins', '2.1.3 Lipids')
        ),
        jsonb_build_object(
          'code', '2.2',
          'heading', 'Organic food sources for macronutrients',
          'details', jsonb_build_array()
        ),
        jsonb_build_object(
          'code', '2.3',
          'heading', 'Functions of macronutrients',
          'details', jsonb_build_array()
        ),
        jsonb_build_object(
          'code', '2.4',
          'heading', 'Digestion of macronutrients',
          'details', jsonb_build_array()
        ),
        jsonb_build_object(
          'code', '2.5',
          'heading', 'Energy metabolism',
          'details', jsonb_build_array()
        ),
        jsonb_build_object(
          'code', '2.6',
          'heading', 'Macronutrient deficiencies',
          'details', jsonb_build_array('2.6.1 Marasmus', '2.6.2 Kwashiorkor', '2.6.3 Marasmic kwashiorkor')
        )
      ),
      jsonb_build_array(
        'Classify macronutrients as per UNICEF food based dietary guidelines',
        'Identify macronutrients deficiencies as per IMAM guidelines'
      ),
      '[]'::jsonb,
      jsonb_build_array(
        '2.1 Classes of macronutrients (Carbohydrates, Proteins, Lipids)',
        '2.2 Organic food sources for macronutrients',
        '2.3 Functions of macronutrients',
        '2.4 Digestion of macronutrients',
        '2.5 Energy metabolism',
        '2.6 Macronutrient deficiencies (Marasmus, Kwashiorkor, Marasmic kwashiorkor)'
      )
    ),
    (
      v_unit_id,
      v_dept_id,
      3,
      'LO3',
      'Apply knowledge of micronutrients',
      0,
      0,
      15,
      'Identify classes, food sources, functions, and deficiencies of micronutrients.',
      jsonb_build_array(
        'Classes of micronutrients are identified as per UNICEF Food-based dietary guideline',
        'Food sources for specific categories of micronutrients are identified as per UNICEF Food-based dietary guideline',
        'Micronutrient functions are determined as per Kenya National Clinical Nutrition and Dietetics Reference Manual',
        'Micronutrients deficiencies are described as per IMAM guideline'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'code', '3.1',
          'heading', 'Classes of micronutrients',
          'details', jsonb_build_array(
            '3.1.1 Vitamins (Water soluble vitamins; Fat soluble vitamins)',
            '3.1.2 Minerals (Macro minerals; Micro minerals)'
          )
        ),
        jsonb_build_object(
          'code', '3.2',
          'heading', 'Food sources of micronutrients',
          'details', jsonb_build_array()
        ),
        jsonb_build_object(
          'code', '3.3',
          'heading', 'Functions of micronutrients',
          'details', jsonb_build_array()
        ),
        jsonb_build_object(
          'code', '3.4',
          'heading', 'Micronutrients deficiencies',
          'details', jsonb_build_array(
            '3.4.1 Anaemia',
            '3.4.2 Goitre',
            '3.4.3 Beriberi',
            '3.4.4 Pellagra',
            '3.4.5 Scurvy',
            '3.4.6 Vitamin A deficiencies',
            '3.4.7 Vitamin D deficiencies'
          )
        )
      ),
      jsonb_build_array(
        'Identify classes of micronutrients as per UNICEF Food-based dietary guidelines',
        'Identify micronutrient deficiencies as per IMAM guidelines'
      ),
      '[]'::jsonb,
      jsonb_build_array(
        '3.1 Classes of micronutrients — Vitamins (Water soluble, Fat soluble) & Minerals (Macro, Micro)',
        '3.2 Food sources of micronutrients',
        '3.3 Functions of micronutrients',
        '3.4 Micronutrients deficiencies (Anaemia, Goitre, Beriberi, Pellagra, Scurvy, Vitamin A deficiencies, Vitamin D deficiencies)'
      )
    ),
    (
      v_unit_id,
      v_dept_id,
      4,
      'LO4',
      'Apply knowledge of socio-cultural and behavioral perspectives in nutrition',
      0,
      0,
      15,
      'Identify social factors, cultural aspects, and behavioural traits influencing nutrition.',
      jsonb_build_array(
        'Social factors in nutrition are identified as per Kenya Demographic and Health Survey (KDHS)',
        'Cultural aspects in nutrition are identified as per KDHS',
        'Behavioural traits in nutrition are identified as per KDHS'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'code', '4.1',
          'heading', 'Social factors in nutrition',
          'details', jsonb_build_array(
            '4.1.1 Social class',
            '4.1.2 Socio-economic aspects',
            '4.1.3 Knowledge and attitude',
            '4.1.4 Religion'
          )
        ),
        jsonb_build_object(
          'code', '4.2',
          'heading', 'Cultural aspects in nutrition',
          'details', jsonb_build_array(
            '4.2.1 Cultural notions',
            '4.2.2 Food taboos',
            '4.2.3 Food myths and misconceptions'
          )
        ),
        jsonb_build_object(
          'code', '4.3',
          'heading', 'Behavioral traits in nutrition',
          'details', jsonb_build_array(
            '4.3.1 Personality traits',
            '4.3.2 Lifestyle changes',
            '4.3.3 Emotional',
            '4.3.4 Personal preferences',
            '4.3.5 Environment'
          )
        )
      ),
      jsonb_build_array(
        'Determine social, cultural and behavioural perspectives in nutrition as per work procedure'
      ),
      '[]'::jsonb,
      jsonb_build_array(
        '4.1 Social factors in nutrition (Social class, Socio-economic aspects, Knowledge and attitude, Religion)',
        '4.2 Cultural aspects in nutrition (Cultural notions, Food taboos, Food myths and misconceptions)',
        '4.3 Behavioral traits in nutrition (Personality traits, Lifestyle changes, Emotional, Personal preferences, Environment)'
      )
    );

  -- 4. Re-link equivalence group 'principles of human nutrition' to the new CDACC unit
  select id into v_group_id
  from public.unit_equivalence_groups
  where canonical_key = 'principles of human nutrition'
    and status = 'active'
  limit 1;

  if v_group_id is not null then
    select id, syllabus_unit_id
    into v_existing_link_id, v_existing_syl_unit_id
    from public.unit_syllabus_links
    where equivalence_group_id = v_group_id
      and status <> 'retired'
    limit 1;

    if v_existing_link_id is not null and v_existing_syl_unit_id <> v_unit_id then
      update public.unit_syllabus_links
      set status = 'retired',
          notes = coalesce(notes || ' ', '') || 'Superseded by TVET CDACC Level 5/6 (0915 551 02 A / 0915 454 02 A) Principles of Human Nutrition.',
          updated_at = now()
      where id = v_existing_link_id;
      v_existing_link_id := null;
    end if;

    if v_existing_link_id is null then
      insert into public.unit_syllabus_links (
        department_id,
        syllabus_unit_id,
        equivalence_group_id,
        unit_id,
        sub_module_codes,
        status,
        notes,
        approved_at,
        updated_at
      )
      values (
        v_dept_id,
        v_unit_id,
        v_group_id,
        null,
        null,
        'approved',
        'Replaced KNEC 20.1.0 with TVET CDACC Level 5/6 (0915 551 02 A / Level 5: 0915 454 02 A, MED/CU/NUD/CC/01/5/MA) Principles of Human Nutrition integrating orientation to the field of nutrition and dietetics.',
        now(),
        now()
      );
    else
      update public.unit_syllabus_links
      set status = 'approved',
          sub_module_codes = null,
          notes = 'Replaced KNEC 20.1.0 with TVET CDACC Level 5/6 (0915 551 02 A / Level 5: 0915 454 02 A, MED/CU/NUD/CC/01/5/MA) Principles of Human Nutrition integrating orientation to the field of nutrition and dietetics.',
          updated_at = now()
      where id = v_existing_link_id;
    end if;
  end if;
end $$;

commit;
