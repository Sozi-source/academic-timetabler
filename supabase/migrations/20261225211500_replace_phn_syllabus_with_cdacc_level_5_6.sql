begin;

-- ============================================================================
-- Replace Principles of Human Nutrition active syllabus link with the
-- comprehensive Level 5/6 integrated curriculum (2025, 80 Hours) phrased in
-- standard academic / institutional wording (no CDACC competency jargon).
--
-- Source documents (identical content across Level 5 & Level 6):
--   - Level 6: MODULARIZED NUTRITION & DIETETICS LEVEL 6 CURRICULUM-REVISED- SILA.pdf
--              (pp. 24-27) & FINAL OS (pp. 22-25) [ISCED: 0915 551 02 A]
--   - Level 5: Curriculum.pdf (pp. 25-28) & Occupational Standard.pdf (pp. 37-40)
--              [ISCED: 0915 454 02 A | MED/CU/NUD/CC/01/5/MA]
--
-- Preserves KNEC 20.1.0 in syllabus_units for audit/history; retires only the
-- active unit_syllabus_links row for equivalence group 'principles of human nutrition'
-- and points it to unit 0915 551 02 A.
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
    raise notice 'HND department not found; skipping PHN integrated syllabus seed.';
    return;
  end if;

  -- 1. Upsert syllabus document (internal provenance retained in source_document & examining_body)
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
    'Principles of Human Nutrition — Integrated Curriculum (Level 5/6, 2025)',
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

  -- 2. Upsert Principles of Human Nutrition (0915 551 02 A / Level 5: 0915 454 02 A)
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
    'This unit introduces students to the field of nutrition and dietetics, foundational nutritional concepts, and the principles governing macronutrients, micronutrients, and socio-cultural and behavioural influences on human nutrition. Learners are oriented to the profession and the nutrition care team before studying nutrient classes, food sources, functions, digestion, energy metabolism, deficiency conditions, and determinants of food choices.',
    jsonb_build_array(
      'Explain foundational nutritional concepts, the field of nutrition and dietetics, and the roles of the nutrition care team',
      'Describe the classes, food sources, functions, digestion, energy metabolism, and deficiencies of macronutrients',
      'Describe the classes, food sources, functions, and deficiencies of micronutrients',
      'Discuss social, cultural, and behavioural factors that influence human nutrition'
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
      'Kenya National Clinical Nutrition and Dietetic Reference Manual',
      'UNICEF Food-Based Dietary Guidelines',
      'Integrated Management of Acute Malnutrition (IMAM) Guideline',
      'Kenya Demographic and Health Survey (KDHS)'
    ),
    jsonb_build_array(
      'Lecture and direct instruction',
      'Class discussions',
      'Demonstrations',
      'Practical sessions',
      'Role play'
    ),
    jsonb_build_array(
      'Written tests',
      'Oral tests',
      'Practical assessment',
      'Assignments'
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

  -- 3. Replace the 4 topics idempotently using standard academic phrasing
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
      '1.0',
      'Introduction to Nutrition and Dietetics',
      0,
      0,
      10,
      'Define foundational nutrition terms, explain the scope and career pathways of nutrition and dietetics, and outline the roles of the nutrition care team.',
      jsonb_build_array(
        'Define basic nutritional terms (nutrition, nutrients, macronutrients, micronutrients, balanced diet, malnutrition, food, dietetics, nutrition status, nutritionist, dietician)',
        'Describe the history and importance of studying nutrition and outline career pathways in nutrition and dietetics',
        'Outline the roles of members of the nutrition care team (nutritionist, dietician, pharmacist, nurse)'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'code', '1.1',
          'heading', 'Basic nutritional concepts',
          'details', jsonb_build_array(
            'Definition of terms: Nutrition',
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
            'History of nutrition and dietetics',
            'Importance of studying nutrition',
            'Career pathways in nutrition and dietetics'
          )
        ),
        jsonb_build_object(
          'code', '1.3',
          'heading', 'Roles of the nutrition care team',
          'details', jsonb_build_array(
            'Nutritionist',
            'Dietician',
            'Pharmacist',
            'Nurse'
          )
        )
      ),
      '[]'::jsonb,
      '[]'::jsonb,
      jsonb_build_array(
        'Basic nutritional concepts (Definition of terms: Nutrition, Nutrients, Macronutrients, Micronutrients, Balanced diet, Malnutrition, Food, Dietetics, Nutrition status, Nutritionist, Dietician)',
        'Orientation to the field of nutrition and dietetics (History of nutrition and dietetics; Importance of studying nutrition; Career pathways in nutrition and dietetics)',
        'Roles of the nutrition care team (Nutritionist, Dietician, Pharmacist, Nurse)'
      )
    ),
    (
      v_unit_id,
      v_dept_id,
      2,
      '2.0',
      'Macronutrients',
      0,
      0,
      20,
      'Classify macronutrients, identify their organic food sources, and explain their functions, digestion, energy metabolism, and deficiency conditions.',
      jsonb_build_array(
        'Classify macronutrients (carbohydrates, proteins, lipids)',
        'Identify organic food sources for each class of macronutrients',
        'Explain the functions of macronutrients in the human body',
        'Describe the digestion of macronutrients',
        'Explain energy metabolism of macronutrients',
        'Describe macronutrient deficiency conditions (marasmus, kwashiorkor, marasmic kwashiorkor)'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'code', '2.1',
          'heading', 'Classes of macronutrients',
          'details', jsonb_build_array('Carbohydrates', 'Proteins', 'Lipids')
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
          'details', jsonb_build_array('Marasmus', 'Kwashiorkor', 'Marasmic kwashiorkor')
        )
      ),
      jsonb_build_array(
        'Classify food samples by macronutrient group using food-based dietary guidelines',
        'Identify clinical features of macronutrient deficiency conditions'
      ),
      '[]'::jsonb,
      jsonb_build_array(
        'Classes of macronutrients (Carbohydrates, Proteins, Lipids)',
        'Organic food sources for macronutrients',
        'Functions of macronutrients',
        'Digestion of macronutrients',
        'Energy metabolism',
        'Macronutrient deficiencies (Marasmus, Kwashiorkor, Marasmic kwashiorkor)'
      )
    ),
    (
      v_unit_id,
      v_dept_id,
      3,
      '3.0',
      'Micronutrients',
      0,
      0,
      15,
      'Classify vitamins and minerals, identify their food sources, explain their functions, and describe common micronutrient deficiency disorders.',
      jsonb_build_array(
        'Classify micronutrients into vitamins (water-soluble and fat-soluble) and minerals (macro-minerals and micro-minerals)',
        'Identify food sources for specific categories of micronutrients',
        'Explain the functions of micronutrients in the human body',
        'Describe common micronutrient deficiency disorders (anaemia, goitre, beriberi, pellagra, scurvy, vitamin A and vitamin D deficiencies)'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'code', '3.1',
          'heading', 'Classes of micronutrients',
          'details', jsonb_build_array(
            'Vitamins (Water-soluble vitamins; Fat-soluble vitamins)',
            'Minerals (Macro-minerals; Micro-minerals)'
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
          'heading', 'Micronutrient deficiencies',
          'details', jsonb_build_array(
            'Anaemia',
            'Goitre',
            'Beriberi',
            'Pellagra',
            'Scurvy',
            'Vitamin A deficiencies',
            'Vitamin D deficiencies'
          )
        )
      ),
      jsonb_build_array(
        'Classify food samples by vitamin and mineral groups',
        'Identify key clinical signs and causes of common micronutrient deficiency disorders'
      ),
      '[]'::jsonb,
      jsonb_build_array(
        'Classes of micronutrients — Vitamins (Water-soluble, Fat-soluble) & Minerals (Macro, Micro)',
        'Food sources of micronutrients',
        'Functions of micronutrients',
        'Micronutrient deficiencies (Anaemia, Goitre, Beriberi, Pellagra, Scurvy, Vitamin A deficiencies, Vitamin D deficiencies)'
      )
    ),
    (
      v_unit_id,
      v_dept_id,
      4,
      '4.0',
      'Socio-Cultural and Behavioural Perspectives in Nutrition',
      0,
      0,
      15,
      'Explain how social factors, cultural beliefs, and behavioural traits influence dietary practices and nutrition status.',
      jsonb_build_array(
        'Explain social factors influencing nutrition (social class, socio-economic aspects, knowledge and attitude, religion)',
        'Describe cultural aspects influencing nutrition (cultural notions, food taboos, food myths and misconceptions)',
        'Discuss behavioural traits affecting dietary choices (personality traits, lifestyle changes, emotional factors, personal preferences, environment)'
      ),
      jsonb_build_array(
        jsonb_build_object(
          'code', '4.1',
          'heading', 'Social factors in nutrition',
          'details', jsonb_build_array(
            'Social class',
            'Socio-economic aspects',
            'Knowledge and attitude',
            'Religion'
          )
        ),
        jsonb_build_object(
          'code', '4.2',
          'heading', 'Cultural aspects in nutrition',
          'details', jsonb_build_array(
            'Cultural notions',
            'Food taboos',
            'Food myths and misconceptions'
          )
        ),
        jsonb_build_object(
          'code', '4.3',
          'heading', 'Behavioural traits in nutrition',
          'details', jsonb_build_array(
            'Personality traits',
            'Lifestyle changes',
            'Emotional factors',
            'Personal preferences',
            'Environment'
          )
        )
      ),
      jsonb_build_array(
        'Analyse how social, cultural, and behavioural factors shape dietary habits in a community setting'
      ),
      '[]'::jsonb,
      jsonb_build_array(
        'Social factors in nutrition (Social class, Socio-economic aspects, Knowledge and attitude, Religion)',
        'Cultural aspects in nutrition (Cultural notions, Food taboos, Food myths and misconceptions)',
        'Behavioural traits in nutrition (Personality traits, Lifestyle changes, Emotional factors, Personal preferences, Environment)'
      )
    );

  -- 4. Re-link equivalence group 'principles of human nutrition' to the new integrated unit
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
          notes = coalesce(notes || ' ', '') || 'Superseded by integrated Level 5/6 Principles of Human Nutrition syllabus (0915 551 02 A / 0915 454 02 A).',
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
        'Replaced KNEC 20.1.0 with integrated Level 5/6 Principles of Human Nutrition syllabus (0915 551 02 A / 0915 454 02 A) phrased in standard academic wording.',
        now(),
        now()
      );
    else
      update public.unit_syllabus_links
      set status = 'approved',
          sub_module_codes = null,
          notes = 'Replaced KNEC 20.1.0 with integrated Level 5/6 Principles of Human Nutrition syllabus (0915 551 02 A / 0915 454 02 A) phrased in standard academic wording.',
          updated_at = now()
      where id = v_existing_link_id;
    end if;
  end if;
end $$;

commit;
