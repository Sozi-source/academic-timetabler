/**
 * Idempotent Seeder: Integrated Level 5/6 Principles of Human Nutrition Syllabus
 *
 * Replaces the active syllabus link for equivalence group 'principles of human nutrition'
 * (CHN 1201, CND 1104, DHN 1207, DND 1104) with the comprehensive 2025 Level 5/6 unit
 * (0915 551 02 A / Level 5: 0915 454 02 A | MED/CU/NUD/CC/01/5/MA, 80 Hours),
 * adapted into standard academic/institutional phrasing (without CDACC competency jargon).
 *
 * Preserves KNEC 20.1.0 in syllabus_units for audit history (retires only the old active link).
 *
 * Run: node scripts/seed-cdacc-phn-syllabus.mjs
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const ENV_PATH = path.join(ROOT, '.env.local');

function readEnv(key) {
  if (process.env[key]) return process.env[key];
  if (!fs.existsSync(ENV_PATH)) return '';
  const text = fs.readFileSync(ENV_PATH, 'utf8');
  const m = text.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
}

const SUB_MODULES = [
  {
    sequence: 1,
    code: '1.0',
    title: 'Introduction to Nutrition and Dietetics',
    theory_hours: 0,
    practical_hours: 0,
    total_hours: 10,
    competence:
      'Define foundational nutrition terms, explain the scope and career pathways of nutrition and dietetics, and outline the roles of the nutrition care team.',
    theory_objectives: [
      'Define basic nutritional terms (nutrition, nutrients, macronutrients, micronutrients, balanced diet, malnutrition, food, dietetics, nutrition status, nutritionist, dietician)',
      'Describe the history and importance of studying nutrition and outline career pathways in nutrition and dietetics',
      'Outline the roles of members of the nutrition care team (nutritionist, dietician, pharmacist, nurse)',
    ],
    theory_content: [
      {
        code: '1.1',
        heading: 'Basic nutritional concepts',
        details: [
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
          'Dietician',
        ],
      },
      {
        code: '1.2',
        heading: 'Orientation to the field of nutrition and dietetics',
        details: [
          'History of nutrition and dietetics',
          'Importance of studying nutrition',
          'Career pathways in nutrition and dietetics',
        ],
      },
      {
        code: '1.3',
        heading: 'Roles of the nutrition care team',
        details: ['Nutritionist', 'Dietician', 'Pharmacist', 'Nurse'],
      },
    ],
    practical_objectives: [],
    practical_content: [],
    summary_content_items: [
      'Basic nutritional concepts (Definition of terms: Nutrition, Nutrients, Macronutrients, Micronutrients, Balanced diet, Malnutrition, Food, Dietetics, Nutrition status, Nutritionist, Dietician)',
      'Orientation to the field of nutrition and dietetics (History of nutrition and dietetics; Importance of studying nutrition; Career pathways in nutrition and dietetics)',
      'Roles of the nutrition care team (Nutritionist, Dietician, Pharmacist, Nurse)',
    ],
  },
  {
    sequence: 2,
    code: '2.0',
    title: 'Macronutrients',
    theory_hours: 0,
    practical_hours: 0,
    total_hours: 20,
    competence:
      'Classify macronutrients, identify their organic food sources, and explain their functions, digestion, energy metabolism, and deficiency conditions.',
    theory_objectives: [
      'Classify macronutrients (carbohydrates, proteins, lipids)',
      'Identify organic food sources for each class of macronutrients',
      'Explain the functions of macronutrients in the human body',
      'Describe the digestion of macronutrients',
      'Explain energy metabolism of macronutrients',
      'Describe macronutrient deficiency conditions (marasmus, kwashiorkor, marasmic kwashiorkor)',
    ],
    theory_content: [
      {
        code: '2.1',
        heading: 'Classes of macronutrients',
        details: ['Carbohydrates', 'Proteins', 'Lipids'],
      },
      { code: '2.2', heading: 'Organic food sources for macronutrients', details: [] },
      { code: '2.3', heading: 'Functions of macronutrients', details: [] },
      { code: '2.4', heading: 'Digestion of macronutrients', details: [] },
      { code: '2.5', heading: 'Energy metabolism', details: [] },
      {
        code: '2.6',
        heading: 'Macronutrient deficiencies',
        details: ['Marasmus', 'Kwashiorkor', 'Marasmic kwashiorkor'],
      },
    ],
    practical_objectives: [
      'Classify food samples by macronutrient group using food-based dietary guidelines',
      'Identify clinical features of macronutrient deficiency conditions',
    ],
    practical_content: [],
    summary_content_items: [
      'Classes of macronutrients (Carbohydrates, Proteins, Lipids)',
      'Organic food sources for macronutrients',
      'Functions of macronutrients',
      'Digestion of macronutrients',
      'Energy metabolism',
      'Macronutrient deficiencies (Marasmus, Kwashiorkor, Marasmic kwashiorkor)',
    ],
  },
  {
    sequence: 3,
    code: '3.0',
    title: 'Micronutrients',
    theory_hours: 0,
    practical_hours: 0,
    total_hours: 15,
    competence:
      'Classify vitamins and minerals, identify their food sources, explain their functions, and describe common micronutrient deficiency disorders.',
    theory_objectives: [
      'Classify micronutrients into vitamins (water-soluble and fat-soluble) and minerals (macro-minerals and micro-minerals)',
      'Identify food sources for specific categories of micronutrients',
      'Explain the functions of micronutrients in the human body',
      'Describe common micronutrient deficiency disorders (anaemia, goitre, beriberi, pellagra, scurvy, vitamin A and vitamin D deficiencies)',
    ],
    theory_content: [
      {
        code: '3.1',
        heading: 'Classes of micronutrients',
        details: [
          'Vitamins (Water-soluble vitamins; Fat-soluble vitamins)',
          'Minerals (Macro-minerals; Micro-minerals)',
        ],
      },
      { code: '3.2', heading: 'Food sources of micronutrients', details: [] },
      { code: '3.3', heading: 'Functions of micronutrients', details: [] },
      {
        code: '3.4',
        heading: 'Micronutrient deficiencies',
        details: [
          'Anaemia',
          'Goitre',
          'Beriberi',
          'Pellagra',
          'Scurvy',
          'Vitamin A deficiencies',
          'Vitamin D deficiencies',
        ],
      },
    ],
    practical_objectives: [
      'Classify food samples by vitamin and mineral groups',
      'Identify key clinical signs and causes of common micronutrient deficiency disorders',
    ],
    practical_content: [],
    summary_content_items: [
      'Classes of micronutrients — Vitamins (Water-soluble, Fat-soluble) & Minerals (Macro, Micro)',
      'Food sources of micronutrients',
      'Functions of micronutrients',
      'Micronutrient deficiencies (Anaemia, Goitre, Beriberi, Pellagra, Scurvy, Vitamin A deficiencies, Vitamin D deficiencies)',
    ],
  },
  {
    sequence: 4,
    code: '4.0',
    title: 'Socio-Cultural and Behavioural Perspectives in Nutrition',
    theory_hours: 0,
    practical_hours: 0,
    total_hours: 15,
    competence:
      'Explain how social factors, cultural beliefs, and behavioural traits influence dietary practices and nutrition status.',
    theory_objectives: [
      'Explain social factors influencing nutrition (social class, socio-economic aspects, knowledge and attitude, religion)',
      'Describe cultural aspects influencing nutrition (cultural notions, food taboos, food myths and misconceptions)',
      'Discuss behavioural traits affecting dietary choices (personality traits, lifestyle changes, emotional factors, personal preferences, environment)',
    ],
    theory_content: [
      {
        code: '4.1',
        heading: 'Social factors in nutrition',
        details: [
          'Social class',
          'Socio-economic aspects',
          'Knowledge and attitude',
          'Religion',
        ],
      },
      {
        code: '4.2',
        heading: 'Cultural aspects in nutrition',
        details: [
          'Cultural notions',
          'Food taboos',
          'Food myths and misconceptions',
        ],
      },
      {
        code: '4.3',
        heading: 'Behavioural traits in nutrition',
        details: [
          'Personality traits',
          'Lifestyle changes',
          'Emotional factors',
          'Personal preferences',
          'Environment',
        ],
      },
    ],
    practical_objectives: [
      'Analyse how social, cultural, and behavioural factors shape dietary habits in a community setting',
    ],
    practical_content: [],
    summary_content_items: [
      'Social factors in nutrition (Social class, Socio-economic aspects, Knowledge and attitude, Religion)',
      'Cultural aspects in nutrition (Cultural notions, Food taboos, Food myths and misconceptions)',
      'Behavioural traits in nutrition (Personality traits, Lifestyle changes, Emotional factors, Personal preferences, Environment)',
    ],
  },
];

async function main() {
  const url = readEnv('NEXT_PUBLIC_SUPABASE_URL');
  const key = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');

  const sb = createClient(url, key, { auth: { persistSession: false } });
  const now = new Date().toISOString();

  const { data: dept, error: deptErr } = await sb
    .from('departments')
    .select('id,code,name')
    .eq('code', 'HND')
    .single();
  if (deptErr || !dept) throw new Error(`Could not resolve HND department: ${deptErr?.message}`);

  const { data: docRow, error: docErr } = await sb
    .from('syllabus_documents')
    .upsert(
      {
        department_id: dept.id,
        curriculum_key: 'tvet_cdacc_nutrition_dietetics_level_5_6',
        name: 'Principles of Human Nutrition — Integrated Curriculum (Level 5/6, 2025)',
        programme_level: 'diploma',
        examining_body: 'TVET CDACC',
        version_number: 1,
        status: 'active',
        source_document:
          'Curriculum/Nutrition and Dietetics Level 6/MODULARIZED NUTRITION & DIETETICS LEVEL 6 CURRICULUM-REVISED- SILA.pdf (pp. 24-27) & FINAL OS (pp. 22-25); Curriculum/Nutrition Level 5/Curriculum.pdf (pp. 25-28) & Occupational Standard.pdf (pp. 37-40)',
        equipment_inventory: {
          materials_for_25_trainees: [
            { item: 'Flip charts', quantity: '-', ratio: '-' },
            { item: 'Whiteboard marker', quantity: '-', ratio: '-' },
            { item: 'Assorted Food models', quantity: '5', ratio: '1:5' },
            { item: 'Food samples', quantity: '5', ratio: '1:5' },
          ],
          tools_and_equipment: [
            { item: 'White board', quantity: '1', ratio: '1:25' },
            { item: 'Laptop', quantity: '1', ratio: '1:25' },
            { item: 'Projector', quantity: '1', ratio: '1:25' },
            { item: 'Storage containers', quantity: '5', ratio: '1:5' },
          ],
          ppe: [
            { item: 'Dust coat', quantity: '25', ratio: '1:1' },
            { item: 'Closed shoes', quantity: '25', ratio: '1:1' },
            { item: 'Gloves', quantity: '25', ratio: '1:1' },
          ],
        },
        updated_at: now,
      },
      { onConflict: 'department_id,curriculum_key,version_number' },
    )
    .select('id')
    .single();
  if (docErr || !docRow) throw new Error(`syllabus_documents upsert failed: ${docErr?.message}`);

  const { data: uRow, error: uErr } = await sb
    .from('syllabus_units')
    .upsert(
      {
        syllabus_document_id: docRow.id,
        department_id: dept.id,
        syllabus_code: '0915 551 02 A',
        module_number: 1,
        title: 'Principles of Human Nutrition',
        description:
          'This unit introduces students to the field of nutrition and dietetics, foundational nutritional concepts, and the principles governing macronutrients, micronutrients, and socio-cultural and behavioural influences on human nutrition. Learners are oriented to the profession and the nutrition care team before studying nutrient classes, food sources, functions, digestion, energy metabolism, deficiency conditions, and determinants of food choices.',
        general_objectives: [
          'Explain foundational nutritional concepts, the field of nutrition and dietetics, and the roles of the nutrition care team',
          'Describe the classes, food sources, functions, digestion, energy metabolism, and deficiencies of macronutrients',
          'Describe the classes, food sources, functions, and deficiencies of micronutrients',
          'Discuss social, cultural, and behavioural factors that influence human nutrition',
        ],
        nominal_hours: 80,
        theory_hours: 0,
        practical_hours: 0,
        suggested_resources: [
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
          'Kenya Demographic and Health Survey (KDHS)',
        ],
        suggested_activities: [
          'Lecture and direct instruction',
          'Class discussions',
          'Demonstrations',
          'Practical sessions',
          'Role play',
        ],
        suggested_evaluation_methods: [
          'Written tests',
          'Oral tests',
          'Practical assessment',
          'Assignments',
        ],
        source_page_start: 24,
        source_page_end: 27,
        missing_pages: [],
        ocr_pages: [],
        source_status: 'complete',
        updated_at: now,
      },
      { onConflict: 'syllabus_document_id,syllabus_code' },
    )
    .select('id')
    .single();
  if (uErr || !uRow) throw new Error(`syllabus_units upsert failed: ${uErr?.message}`);

  const { error: delErr } = await sb
    .from('syllabus_sub_modules')
    .delete()
    .eq('syllabus_unit_id', uRow.id);
  if (delErr) throw new Error(`syllabus_sub_modules delete failed: ${delErr.message}`);

  const { error: insErr } = await sb.from('syllabus_sub_modules').insert(
    SUB_MODULES.map((sm) => ({
      syllabus_unit_id: uRow.id,
      department_id: dept.id,
      ...sm,
    })),
  );
  if (insErr) throw new Error(`syllabus_sub_modules insert failed: ${insErr.message}`);

  const { data: group, error: gErr } = await sb
    .from('unit_equivalence_groups')
    .select('id,canonical_name')
    .eq('canonical_key', 'principles of human nutrition')
    .eq('status', 'active')
    .single();
  if (gErr || !group) throw new Error(`Equivalence group not found: ${gErr?.message}`);

  const { data: existing } = await sb
    .from('unit_syllabus_links')
    .select('id,syllabus_unit_id,notes')
    .eq('equivalence_group_id', group.id)
    .neq('status', 'retired')
    .maybeSingle();

  const linkNotes =
    'Replaced KNEC 20.1.0 with integrated Level 5/6 Principles of Human Nutrition syllabus (0915 551 02 A / 0915 454 02 A) phrased in standard academic wording.';

  if (existing && existing.syllabus_unit_id !== uRow.id) {
    const { error: retireErr } = await sb
      .from('unit_syllabus_links')
      .update({
        status: 'retired',
        notes: `${existing.notes ? `${existing.notes} ` : ''}Superseded by integrated Level 5/6 Principles of Human Nutrition syllabus (0915 551 02 A / 0915 454 02 A).`,
        updated_at: now,
      })
      .eq('id', existing.id);
    if (retireErr) throw new Error(`Retire old link failed: ${retireErr.message}`);
  }

  if (!existing || existing.syllabus_unit_id !== uRow.id) {
    const { error: linkErr } = await sb.from('unit_syllabus_links').insert({
      department_id: dept.id,
      syllabus_unit_id: uRow.id,
      equivalence_group_id: group.id,
      unit_id: null,
      sub_module_codes: null,
      status: 'approved',
      notes: linkNotes,
      approved_at: now,
      updated_at: now,
    });
    if (linkErr) throw new Error(`Insert new link failed: ${linkErr.message}`);
  } else {
    const { error: updErr } = await sb
      .from('unit_syllabus_links')
      .update({
        status: 'approved',
        sub_module_codes: null,
        notes: linkNotes,
        updated_at: now,
      })
      .eq('id', existing.id);
    if (updErr) throw new Error(`Update link failed: ${updErr.message}`);
  }

  console.log(`Seeded document: ${docRow.id}`);
  console.log(`Seeded unit 0915 551 02 A (Principles of Human Nutrition): ${uRow.id}`);
  console.log(`Seeded ${SUB_MODULES.length} topics (1.0-4.0) with standard academic phrasing.`);
  console.log(`Linked equivalence group '${group.canonical_name}' (${group.id}) -> 0915 551 02 A.`);
}

main().catch((e) => {
  console.error('SEED ERROR:', e);
  process.exit(1);
});
