begin;

-- ============================================================================
-- Update Integrated Principles of Human Nutrition syllabus (0915 551 02 A)
--
-- Requirements:
--   - Retain all initial Principles of Human Nutrition (KNEC 20.1.0) topics:
--     Introduction to Nutrition, Macronutrients (Carbohydrates, Proteins, Lipids),
--     Digestion of Specific Food Nutrients, Energy Metabolism/Balance, Water,
--     Micronutrients (Vitamins, Minerals), Malnutrition, and Emerging Issues.
--   - Add topics from Introduction to Nutrition and Dietetics (KNEC 11.1.0):
--     Orientation/Roles/Skills, Standards/Ethics/Code of Conduct, Principles of
--     Dietetics & Diet Planning, Nutrient Intake & Utilization, Modern Dietetic
--     Practice & Nutrition in Disease Management.
--   - Remove Socio-Cultural and Behavioural Perspectives topic.
--   - Preserve KNEC 20.1.0 and 11.1.0 verbatim in syllabus_units for audit history.
--
-- Totals: 38T / 42P / 80h (15 topics).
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
    raise notice 'HND department not found; skipping PHN integrated syllabus update.';
    return;
  end if;

  -- 1. Upsert syllabus document provenance
  insert into public.syllabus_documents (
    department_id,
    curriculum_key,
    name,
    programme_level,
    examining_body,
    version_number,
    status,
    source_document,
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
    'Integrated from KNEC Diploma in Nutrition & Dietetics 20.1.0 Principles of Human Nutrition (pp. 223-232), 11.1.0 Introduction to Nutrition and Dietetics (pp. 138-145), and Level 5/6 2025 Curriculum (0915 551 02 A / 0915 454 02 A; excluding socio-cultural and behavioural perspectives).',
    now()
  )
  on conflict (department_id, curriculum_key, version_number)
  do update set
    name = excluded.name,
    programme_level = excluded.programme_level,
    examining_body = excluded.examining_body,
    status = excluded.status,
    source_document = excluded.source_document,
    updated_at = now()
  returning id into v_doc_id;

  -- 2. Upsert integrated Principles of Human Nutrition unit (38T / 42P / 80h)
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
    'This unit equips learners with foundational knowledge, skills, and professional attitudes in human nutrition and dietetics. It preserves all core principles of human nutrition—macronutrients (carbohydrates, proteins, lipids), digestion, absorption, metabolism, excretion, energy balance, water, micronutrients (vitamins and minerals), malnutrition, and emerging issues—while integrating key topics from Introduction to Nutrition and Dietetics, including orientation to the profession, roles of the nutrition care team, professional standards, ethics and code of conduct, principles of dietetics and diet planning, nutrient intake and utilization, and modern nutrition practice in disease management.',
    '["Define foundational nutrition and dietetics terms, explain nutrition as a science, and describe the history, importance, and basic principles of human nutrition","Describe the roles of nutritionists, dieticians, and the nutrition care team, together with essential skills and career pathways in nutrition and dietetics","Explain professional standards, ethics, code of conduct, and disciplinary accountability in nutrition and dietetics practice","Apply principles of dietetics, dietary reference intakes, and diet planning tools to plan balanced diets","Describe the classification, food sources, functions, digestion, absorption, metabolism, and excretion of macronutrients (carbohydrates, proteins, and lipids)","Evaluate energy values of foods, energy balance, and dietary energy requirements for individuals and groups","Explain the functions, balance, recommended intake, and deficiency disorders of water in the human body","Describe the classification, food sources, functions, recommended dietary allowances, absorption, metabolism, and deficiency disorders of micronutrients (vitamins and minerals)","Explain the types, causes, conceptual framework, and clinical deficiency conditions of malnutrition","Describe modern dietetic practice, the role of nutrition in disease management, and strategies for addressing emerging issues and trends in human nutrition"]'::jsonb,
    80,
    38,
    42,
    '["Flip charts","Whiteboard marker","Assorted Food models (5; ratio 1:5)","Food samples (5; ratio 1:5)","White board (1; ratio 1:25)","Laptop (1; ratio 1:25)","Projector (1; ratio 1:25)","Storage containers (5; ratio 1:5)","PPE: Dust coat (25; ratio 1:1)","PPE: Closed shoes (25; ratio 1:1)","PPE: Gloves (25; ratio 1:1)","Food composition tables","Food commodities","Training manuals","Reference manuals","Textbooks","Handouts","Journals and relevant articles related to nutrition and dietetics","Magazines","Internet","Resource persons","Interactive software","Kenya National Clinical Nutrition and Dietetic Reference Manual","UNICEF Food-Based Dietary Guidelines","Integrated Management of Acute Malnutrition (IMAM) Guideline","Professional code of conduct and ethics guidelines for nutritionists and dieticians"]'::jsonb,
    '["Lecture and direct instruction","Class and group discussions","Demonstrations","Practical sessions and exercises","Case studies","Role play","Presentations","Researching","Field study on emerging trends"]'::jsonb,
    '["Written tests","Oral tests","Practical assessment and observation","Continuous assessments","Assignments","Presentations","Question and answer","Reports","Written examination"]'::jsonb,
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

  -- 3. Replace sub-modules idempotently (15 topics, no socio-cultural/behavioural topic)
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
      3,
      3,
      6,
      'Define foundational nutrition and dietetics terms, classify foods, explain nutrition as a science, and trace historical and current trends in the field.',
      '["Define basic terms used in human nutrition and dietetics (food, diet, nutrition, human nutrition, nutrients, macronutrients, micronutrients, balanced diet, malnutrition, dietetics, nutrition status, nutritionist, dietician)","Describe the classification of foods","Explain nutrition as a science and discuss basic principles of human nutrition","Discuss the history, current trends, and importance of studying nutrition and dietetics","Explain professional requirements and classification of nutritionists and dieticians"]'::jsonb,
      '[{"code":"1.1","heading":"Basic nutritional concepts and definition of terms","details":["Food","Diet","Nutrition and human nutrition","Nutrients","Macronutrients","Micronutrients","Balanced diet","Malnutrition","Dietetics","Nutrition status","Nutritionist","Dietician"]},{"code":"1.2","heading":"Classification of foods","details":[]},{"code":"1.3","heading":"Nutrition as a science and basic principles of human nutrition","details":[]},{"code":"1.4","heading":"History, current trends, and importance of nutrition and dietetics","details":[]},{"code":"1.5","heading":"Professional requirements and classification of nutritionists and dieticians","details":[]}]'::jsonb,
      '["Classify different food components into appropriate food groups","Outline professional requirements for nutritionists and dieticians"]'::jsonb,
      '[{"code":"1.1P","heading":"Classification of foods","details":[]},{"code":"1.2P","heading":"Professional requirements for nutritionists and dieticians","details":[]}]'::jsonb,
      '["Meaning of terms (food, diet, nutrition, nutrients, macronutrients, micronutrients, balanced diet, malnutrition, dietetics, nutrition status, nutritionist, dietician)","Classification of foods","Nutrition as a science and basic principles of human nutrition","Historical and current trends and importance of studying nutrition","Professional requirements and classification of nutritionists and dieticians"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      2,
      '2.0',
      'Orientation, Roles, and Skills in Nutrition and Dietetics',
      3,
      4,
      7,
      'Describe the roles of nutritionists, dieticians, and the multidisciplinary nutrition care team, and demonstrate essential professional skills and competences.',
      '["Discuss the roles and responsibilities of nutritionists and dieticians","Outline the roles of members of the nutrition care team and interaction with other health professionals","Describe career pathways and opportunities in nutrition and dietetics","Explain essential skills and core competences in nutrition and dietetics"]'::jsonb,
      '[{"code":"2.1","heading":"Roles and responsibilities of nutritionists and dieticians","details":[]},{"code":"2.2","heading":"Roles of the nutrition care team and interprofessional interaction","details":["Nutritionist","Dietician","Pharmacist","Nurse","Other health professionals"]},{"code":"2.3","heading":"Career pathways and opportunities in nutrition and dietetics","details":[]},{"code":"2.4","heading":"Essential skills and competences in nutrition and dietetics","details":[]}]'::jsonb,
      '["Demonstrate the roles and responsibilities of nutritionists and dieticians within the care team","Apply essential skills in nutrition and dietetics practice"]'::jsonb,
      '[{"code":"2.1P","heading":"Role-playing responsibilities of nutritionists and dieticians in the nutrition care team","details":[]},{"code":"2.2P","heading":"Applying essential skills in nutrition and dietetics","details":[]}]'::jsonb,
      '["Roles and responsibilities of nutritionists and dieticians","Roles of the nutrition care team and interaction with other health professionals","Career pathways and opportunities in nutrition and dietetics","Essential skills and competences in nutrition and dietetics"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      3,
      '3.0',
      'Standards, Ethics, and Code of Conduct in Nutrition and Dietetics',
      2,
      2,
      4,
      'Apply professional standards, ethical principles, and the code of conduct governing nutrition and dietetics practice.',
      '["Explain professional standards in nutrition and dietetics","Explain ethics and the code of conduct in nutrition and dietetics practice","State disciplinary actions for unethical behaviour and breaches of the code of conduct"]'::jsonb,
      '[{"code":"3.1","heading":"Standards in the nutrition and dietetics profession","details":[]},{"code":"3.2","heading":"Ethics and code of conduct in nutrition and dietetics practice","details":["Core ethical principles","Confidentiality and informed consent","Professional integrity and accountability","Scope of practice and evidence-based care"]},{"code":"3.3","heading":"Disciplinary action for unethical behaviour in nutrition and dietetics","details":[]}]'::jsonb,
      '["Identify ethical issues and code of conduct requirements in nutrition and dietetics scenarios","Uphold professional standards and the code of conduct in practice"]'::jsonb,
      '[{"code":"3.1P","heading":"Identifying ethics and code of conduct requirements in nutrition and dietetics","details":[]},{"code":"3.2P","heading":"Upholding professional standards and code of conduct","details":[]}]'::jsonb,
      '["Standards in the nutrition and dietetics profession","Ethics and code of conduct in nutrition and dietetics practice","Disciplinary action for unethical behaviour in nutrition and dietetics"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      4,
      '4.0',
      'Principles of Dietetics and Diet Planning',
      4,
      4,
      8,
      'Apply dietary reference intakes, principles of diet planning, and standard diet planning tools in dietary management.',
      '["Explain key terms used in dietetics and dietary reference intakes","Describe Recommended Dietary Allowances (RDA), Recommended Nutrient Intakes (RNI), Adequate Intakes (AI), and Tolerable Upper Intake Levels (UL)","Discuss the principles of diet planning","Describe tools used in diet planning (food guide pyramid, food composition tables, food groups, food exchange lists)"]'::jsonb,
      '[{"code":"4.1","heading":"Meaning of terms in dietetics","details":[]},{"code":"4.2","heading":"Dietary reference intakes","details":["Recommended Dietary Allowances (RDA)","Recommended Nutrient Intakes (RNI)","Adequate Intakes (AI)","Tolerable Upper Intake Levels (UL)"]},{"code":"4.3","heading":"Principles of diet planning","details":[]},{"code":"4.4","heading":"Diet planning tools","details":["Food guide pyramid","Food composition tables","Food groups","Food exchange lists"]}]'::jsonb,
      '["Apply principles of dietetics and dietary reference intakes","Use diet planning tools to plan balanced meals and diets"]'::jsonb,
      '[{"code":"4.1P","heading":"Applying principles of dietetics","details":[]},{"code":"4.2P","heading":"Applying principles of diet planning and tools in diet management","details":[]}]'::jsonb,
      '["Meaning of terms in dietetics","Recommended Dietary Allowances (RDA), Recommended Nutrient Intakes (RNI), Adequate Intakes (AI), and Tolerable Upper Intake Levels (UL)","Principles of diet planning","Diet planning tools (food guide pyramid, food composition tables, food groups, food exchange lists)"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      5,
      '5.0',
      'Macronutrients: Carbohydrates',
      2,
      2,
      4,
      'Classify carbohydrates, identify their organic food sources, and explain the functions of carbohydrates and dietary fibre in the human body.',
      '["Classify carbohydrates","Identify organic food sources of carbohydrates","Discuss functions of carbohydrates in the human body","Explain the functions of dietary fibre"]'::jsonb,
      '[{"code":"5.1","heading":"Classification of carbohydrates","details":[]},{"code":"5.2","heading":"Food sources of carbohydrates","details":[]},{"code":"5.3","heading":"Functions of carbohydrates in the body","details":[]},{"code":"5.4","heading":"Dietary fibre","details":[]}]'::jsonb,
      '["Identify food sources of carbohydrates","Classify carbohydrate-rich foods using food-based dietary guidelines"]'::jsonb,
      '[{"code":"5.1P","heading":"Classification of carbohydrates","details":[]}]'::jsonb,
      '["Classification of carbohydrates","Sources of carbohydrates","Functions of carbohydrates in the body","Dietary fibre"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      6,
      '6.0',
      'Macronutrients: Proteins',
      2,
      2,
      4,
      'Identify food sources of proteins, classify amino acids and proteins, and compare protein quality across food sources.',
      '["Explain meaning of terms related to proteins","Explain the classification of proteins and essential amino acids","Describe the structure of proteins","Describe food sources of proteins","Describe functions of proteins in the body","Explain protein quality assessment"]'::jsonb,
      '[{"code":"6.1","heading":"Meaning of terms","details":[]},{"code":"6.2","heading":"Classification of proteins","details":["Building blocks (amino acids)","Essential amino acids"]},{"code":"6.3","heading":"Structure of proteins","details":[]},{"code":"6.4","heading":"Sources of proteins","details":[]},{"code":"6.5","heading":"Functions of proteins","details":[]},{"code":"6.6","heading":"Protein quality assessment","details":["Biological value","Protein utilization level","Content of essential amino acids"]}]'::jsonb,
      '["Classify amino acids","Assess the quality of proteins from different food sources"]'::jsonb,
      '[{"code":"6.1P","heading":"Classification of amino acids","details":[]},{"code":"6.2P","heading":"Protein quality assessment","details":[]}]'::jsonb,
      '["Meaning of terms","Classification of proteins (building blocks, essential amino acids)","Structure of proteins","Sources of proteins","Functions of proteins","Quality of proteins and protein quality assessment"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      7,
      '7.0',
      'Macronutrients: Lipids',
      2,
      2,
      4,
      'Distinguish types and classifications of lipids, explain their functions in the body, and describe lipid hydrolysis.',
      '["Explain meaning of terms related to lipids","Describe types of lipids","Explain the classification of lipids","Describe the functions of lipids in the body","Describe lipid hydrolysis"]'::jsonb,
      '[{"code":"7.1","heading":"Meaning of terms","details":[]},{"code":"7.2","heading":"Types of lipids","details":[]},{"code":"7.3","heading":"Classification of lipids","details":[]},{"code":"7.4","heading":"Functions of lipids in the body","details":[]},{"code":"7.5","heading":"Lipid hydrolysis","details":[]}]'::jsonb,
      '["Classify lipids","Identify lipid spoilage and hydrolysis products"]'::jsonb,
      '[{"code":"7.1P","heading":"Classification of lipids","details":[]},{"code":"7.2P","heading":"Lipid hydrolysis products","details":[]}]'::jsonb,
      '["Meaning of terms","Types of lipids","Classification of lipids","Functions of lipids in the body","Lipid hydrolysis"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      8,
      '8.0',
      'Digestion, Absorption, Metabolism, and Excretion of Nutrients',
      3,
      3,
      6,
      'Describe the digestion, absorption, metabolism, and excretion of macronutrients and explain factors influencing nutrient intake, availability, and utilization.',
      '["Explain the digestion of carbohydrates","Explain the digestion of proteins","Explain the digestion of fats and oils","Describe absorption, metabolism, and excretion of nutrients","Explain factors influencing nutrient intake, availability, and utilization"]'::jsonb,
      '[{"code":"8.1","heading":"Digestion of carbohydrates","details":[]},{"code":"8.2","heading":"Digestion of proteins","details":[]},{"code":"8.3","heading":"Digestion of fats and oils","details":[]},{"code":"8.4","heading":"Absorption, metabolism, and excretion of nutrients","details":[]},{"code":"8.5","heading":"Factors influencing nutrient intake, availability, and utilization","details":["Factors influencing nutrient intake","Factors influencing nutrient availability","Factors affecting nutrient utilization"]}]'::jsonb,
      '["Explain the stages of digestion of carbohydrates, proteins, and fats/oils","Identify factors influencing nutrient intake and utilization"]'::jsonb,
      '[{"code":"8.1P","heading":"Digestion of carbohydrates, proteins, and fats/oils","details":[]},{"code":"8.2P","heading":"Identifying factors influencing nutrient intake and utilization","details":[]}]'::jsonb,
      '["Digestion of carbohydrates, proteins, and fats/oils","Absorption, metabolism, and excretion of nutrients","Factors influencing nutrient intake, availability, and utilization"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      9,
      '9.0',
      'Energy Metabolism and Balance',
      2,
      2,
      4,
      'Evaluate energy values of foods and nutrients, explain energy balance, and calculate dietary energy requirements for individuals and groups.',
      '["Explain terms used in energy metabolism and balance","Identify energy values of various foods and food nutrients","Explain energy balance","Calculate dietary energy requirements of individuals and/or groups"]'::jsonb,
      '[{"code":"9.1","heading":"Meaning of terms","details":[]},{"code":"9.2","heading":"Energy values of various foods and food nutrients","details":[]},{"code":"9.3","heading":"Energy balance","details":[]},{"code":"9.4","heading":"Calculation of dietary requirements of individuals and/or groups","details":[]}]'::jsonb,
      '["Determine energy values of various foods and diets","Calculate dietary energy requirements for individuals and/or groups"]'::jsonb,
      '[{"code":"9.1P","heading":"Determining energy values of various foods and diets","details":[]},{"code":"9.2P","heading":"Calculating dietary energy requirements for individuals and/or groups","details":[]}]'::jsonb,
      '["Meaning of terms","Energy values of various foods and food nutrients","Energy balance","Calculation of dietary requirements of individuals and/or groups"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      10,
      '10.0',
      'Water',
      1,
      2,
      3,
      'Explain the physiological roles of water, assess water balance, and advise on recommended water intake and deficiency disorders.',
      '["Explain the functions of water in the body","Describe water uptake and losses from the body (water balance)","Determine recommended daily allowance for water","Describe water deficiency disorders"]'::jsonb,
      '[{"code":"10.1","heading":"Functions of water in the body","details":[]},{"code":"10.2","heading":"Water uptake and loss (water balance)","details":[]},{"code":"10.3","heading":"Recommended daily allowance for water","details":[]},{"code":"10.4","heading":"Water deficiency disorders","details":[]}]'::jsonb,
      '["Determine water balance"]'::jsonb,
      '[{"code":"10.1P","heading":"Determining water balance","details":[]}]'::jsonb,
      '["Functions of water in the body","Water uptake and loss (water balance)","Recommended daily allowance for water","Water deficiency disorders"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      11,
      '11.0',
      'Micronutrients: Vitamins',
      2,
      4,
      6,
      'Classify water-soluble and fat-soluble vitamins, identify their food sources, explain their functions, RDAs, metabolism, and deficiency disorders.',
      '["Explain terms related to vitamins","Classify vitamins into water-soluble and fat-soluble vitamins","Identify food sources and functions of vitamins","Describe absorption, metabolism, and assimilation of vitamins","State recommended dietary allowances (RDA) for vitamins","Describe vitamin deficiency disorders (beriberi, pellagra, scurvy, vitamin A and vitamin D deficiencies)"]'::jsonb,
      '[{"code":"11.1","heading":"Meaning of terms","details":[]},{"code":"11.2","heading":"Classification of vitamins","details":["Water-soluble vitamins","Fat-soluble vitamins"]},{"code":"11.3","heading":"Food sources and functions of vitamins","details":[]},{"code":"11.4","heading":"Absorption, metabolism, and assimilation","details":[]},{"code":"11.5","heading":"Recommended dietary allowances (RDA)","details":[]},{"code":"11.6","heading":"Vitamin deficiencies","details":["Beriberi","Pellagra","Scurvy","Vitamin A deficiencies","Vitamin D deficiencies"]}]'::jsonb,
      '["Classify food samples by water-soluble and fat-soluble vitamin groups","Identify clinical signs and food sources for preventing vitamin deficiency disorders"]'::jsonb,
      '[{"code":"11.1P","heading":"Identifying food sources of vitamins","details":[]}]'::jsonb,
      '["Meaning of terms","Classification of vitamins (water-soluble and fat-soluble)","Food sources and functions of vitamins","Absorption, metabolism, and assimilation","Recommended dietary allowances (RDA)","Deficiency disorders (beriberi, pellagra, scurvy, vitamin A and vitamin D deficiencies)"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      12,
      '12.0',
      'Micronutrients: Minerals',
      2,
      4,
      6,
      'Classify macro-minerals and micro-minerals, identify their food sources, explain their functions, RDAs, metabolism, and deficiency disorders.',
      '["Explain terms related to minerals","Describe macro-minerals and micro-minerals (sources, RDA, absorption, metabolism, assimilation, functions, and deficiency)","Describe common mineral deficiency disorders (anaemia, goitre)"]'::jsonb,
      '[{"code":"12.1","heading":"Meaning of terms","details":[]},{"code":"12.2","heading":"Macro-minerals","details":["Food sources and functions","Recommended dietary allowances (RDA)","Absorption, metabolism, and assimilation","Deficiency overview"]},{"code":"12.3","heading":"Micro-minerals","details":["Food sources and functions","Recommended dietary allowances (RDA)","Absorption, metabolism, and assimilation","Deficiency disorders (anaemia, goitre)"]}]'::jsonb,
      '["Identify food sources of macro-minerals and micro-minerals","Identify key clinical signs and causes of common mineral deficiency disorders"]'::jsonb,
      '[{"code":"12.1P","heading":"Identifying food sources of macro- and micro-minerals","details":[]}]'::jsonb,
      '["Meaning of terms","Classification of minerals (macro-minerals and micro-minerals)","Food sources and functions of minerals","Recommended dietary allowances (RDA)","Absorption, metabolism, and assimilation","Deficiency disorders (anaemia, goitre)"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      13,
      '13.0',
      'Malnutrition and Deficiency Disorders',
      2,
      2,
      4,
      'Describe types, causes, and the conceptual framework of malnutrition, and identify clinical features of macronutrient and micronutrient deficiency disorders.',
      '["Explain terms related to malnutrition","Describe types of malnutrition, including macronutrient and micronutrient deficiency disorders","Determine causes and explain the conceptual framework of malnutrition"]'::jsonb,
      '[{"code":"13.1","heading":"Meaning of terms","details":[]},{"code":"13.2","heading":"Types of malnutrition and deficiency disorders","details":["Macronutrient deficiencies (marasmus, kwashiorkor, marasmic kwashiorkor)","Micronutrient deficiencies (anaemia, goitre, beriberi, pellagra, scurvy, vitamin A and vitamin D deficiencies)"]},{"code":"13.3","heading":"Causes of malnutrition","details":[]},{"code":"13.4","heading":"Conceptual framework of malnutrition","details":[]}]'::jsonb,
      '["Identify types and clinical features of malnutrition and deficiency conditions","Identify causes of malnutrition using the conceptual framework"]'::jsonb,
      '[{"code":"13.1P","heading":"Identifying types and clinical features of malnutrition","details":[]},{"code":"13.2P","heading":"Analyzing causes of malnutrition","details":[]}]'::jsonb,
      '["Meaning of terms","Types of malnutrition (marasmus, kwashiorkor, marasmic kwashiorkor, and micronutrient deficiencies)","Causes of malnutrition","Conceptual framework of malnutrition"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      14,
      '14.0',
      'Modern Dietetic Practice and Nutrition in Disease Management',
      6,
      4,
      10,
      'Describe modern nutritional and dietetic practice, contemporary issues, and the foundational role of nutrition in disease management.',
      '["Explain modern nutritional and dietetic practices and contemporary issues in the profession","Explain key terms used in nutrition and disease management","Discuss nutrient requirements for various disease conditions","Describe the importance of managing diseases using nutrition"]'::jsonb,
      '[{"code":"14.1","heading":"Modern nutritional and dietetic practices","details":[]},{"code":"14.2","heading":"Contemporary issues in nutrition and dietetics","details":[]},{"code":"14.3","heading":"Introduction to nutrition in disease management","details":["Meaning of terms","Nutrient requirements for various disease conditions","Disease management using nutrition"]}]'::jsonb,
      '["Identify modern nutritional and dietetic practices and contemporary issues","Apply foundational nutritional knowledge in disease management case scenarios"]'::jsonb,
      '[{"code":"14.1P","heading":"Identifying modern nutritional and dietetic practices","details":[]},{"code":"14.2P","heading":"Applying nutritional knowledge in disease management","details":[]}]'::jsonb,
      '["Modern nutritional and dietetic practices","Contemporary issues in nutrition and dietetics","Nutrient requirements for various disease conditions","Disease management using nutrition"]'::jsonb
    ),
    (
      v_unit_id,
      v_dept_id,
      15,
      '15.0',
      'Emerging Issues and Trends in Nutrition and Dietetics',
      2,
      2,
      4,
      'Identify national and global emerging issues and trends in human nutrition and develop strategies to address associated challenges.',
      '["Discuss national and global perspectives, emerging issues, and trends in human nutrition","Discuss challenges posed by emerging trends and issues","Explain ways of coping with emerging challenges"]'::jsonb,
      '[{"code":"15.1","heading":"National and global perspectives, emerging issues, and trends","details":[]},{"code":"15.2","heading":"Challenges posed by emerging trends","details":[]},{"code":"15.3","heading":"Strategies for coping with emerging issues and trends","details":[]}]'::jsonb,
      '["Carry out a field study or review on emerging trends in nutrition and dietetics","Develop strategies to address emerging trends and challenges"]'::jsonb,
      '[{"code":"15.1P","heading":"Field study on emerging trends","details":[]},{"code":"15.2P","heading":"Strategies addressing emerging trends and issues","details":[]}]'::jsonb,
      '["National and global perspectives to human nutrition","Emerging issues and trends","Challenges","Coping with emerging issues and trends"]'::jsonb
    );

  -- 4. Keep equivalence group 'principles of human nutrition' linked to 0915 551 02 A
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
          notes = coalesce(notes || ' ', '') || 'Superseded by integrated Principles of Human Nutrition syllabus (0915 551 02 A).',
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
        'Integrated Principles of Human Nutrition (KNEC 20.1.0 retained + KNEC 11.1.0 Introduction to Nutrition topics including Standards, Ethics & Code of Conduct; socio-cultural and behavioural perspectives removed).',
        now(),
        now()
      );
    else
      update public.unit_syllabus_links
      set status = 'approved',
          sub_module_codes = null,
          notes = 'Integrated Principles of Human Nutrition (KNEC 20.1.0 retained + KNEC 11.1.0 Introduction to Nutrition topics including Standards, Ethics & Code of Conduct; socio-cultural and behavioural perspectives removed).',
          updated_at = now()
      where id = v_existing_link_id;
    end if;
  end if;
end $$;

commit;
