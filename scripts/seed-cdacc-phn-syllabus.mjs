/**
 * Idempotent Seeder: TVET CDACC Level 5/6 Principles of Human Nutrition
 *
 * Replaces the active syllabus link for equivalence group 'principles of human nutrition'
 * (CHN 1201, CND 1104, DHN 1207, DND 1104) with the comprehensive 2025 TVET CDACC
 * Level 5/6 unit (0915 551 02 A / Level 5: 0915 454 02 A | MED/CU/NUD/CC/01/5/MA, 80 Hours).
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
    code: 'LO1',
    title: 'Apply knowledge of nutrition',
    theory_hours: 0,
    practical_hours: 0,
    total_hours: 10,
    competence:
      'Apply basic nutritional concepts, carry out orientation to the field of nutrition and dietetics, and outline roles of the nutrition care team.',
    theory_objectives: [
      'Basic nutritional concepts are applied as per Kenya National Clinical Nutrition and Dietetic Reference Manual',
      'Orientation to the field of nutrition and dietetics is carried out as per work procedure',
      'Roles of the nutrition care team are outlined as per work procedure',
    ],
    theory_content: [
      {
        code: '1.1',
        heading: 'Basic nutritional concepts',
        details: [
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
          'Dietician',
        ],
      },
      {
        code: '1.2',
        heading: 'Orientation to the field of nutrition and dietetics',
        details: [
          '1.2.1 History of nutrition and dietetics',
          '1.2.2 Importance of studying nutrition',
          '1.2.3 Career pathways in nutrition and dietetics',
        ],
      },
      {
        code: '1.3',
        heading: 'Roles of the nutrition care team',
        details: [
          '1.3.1 Nutritionist',
          '1.3.2 Dietician',
          '1.3.3 Pharmacist',
          '1.3.4 Nurse',
        ],
      },
    ],
    practical_objectives: [],
    practical_content: [],
    summary_content_items: [
      '1.1 Basic nutritional concepts (Definition of terms: Nutrition, Nutrients, Macronutrients, Micronutrients, Balanced diet, Malnutrition, Food, Dietetics, Nutrition status, Nutritionist, Dietician)',
      '1.2 Orientation to the field of nutrition and dietetics (History of nutrition and dietetics; Importance of studying nutrition; Career pathways in nutrition and dietetics)',
      '1.3 Roles of the nutrition care team (Nutritionist, Dietician, Pharmacist, Nurse)',
    ],
  },
  {
    sequence: 2,
    code: 'LO2',
    title: 'Apply knowledge of macronutrients',
    theory_hours: 0,
    practical_hours: 0,
    total_hours: 20,
    competence:
      'Classify macronutrients, identify organic food sources, describe functions, digestion, energy metabolism, and macronutrient deficiencies.',
    theory_objectives: [
      "Classes of macronutrients are identified as per United Nations Children's Fund (UNICEF) Food based dietary guideline",
      'Organic food sources for specific categories of macronutrients are identified as per UNICEF Food-based dietary guideline',
      'Functions of macronutrients are identified as per Kenya National Clinical Nutrition and Dietetic Reference Manual',
      'Digestion of macronutrients is described as per Kenya National Clinical Nutrition and Dietetic Reference Manual',
      'Energy metabolism of macronutrients is determined as per Kenya National Clinical Nutrition and Dietetic Reference Manual',
      'Macronutrients deficiencies are described as per Integrated Management of Acute Malnutrition (IMAM) guideline',
    ],
    theory_content: [
      {
        code: '2.1',
        heading: 'Classes of macronutrients',
        details: ['2.1.1 Carbohydrates', '2.1.2 Proteins', '2.1.3 Lipids'],
      },
      { code: '2.2', heading: 'Organic food sources for macronutrients', details: [] },
      { code: '2.3', heading: 'Functions of macronutrients', details: [] },
      { code: '2.4', heading: 'Digestion of macronutrients', details: [] },
      { code: '2.5', heading: 'Energy metabolism', details: [] },
      {
        code: '2.6',
        heading: 'Macronutrient deficiencies',
        details: ['2.6.1 Marasmus', '2.6.2 Kwashiorkor', '2.6.3 Marasmic kwashiorkor'],
      },
    ],
    practical_objectives: [
      'Classify macronutrients as per UNICEF food based dietary guidelines',
      'Identify macronutrients deficiencies as per IMAM guidelines',
    ],
    practical_content: [],
    summary_content_items: [
      '2.1 Classes of macronutrients (Carbohydrates, Proteins, Lipids)',
      '2.2 Organic food sources for macronutrients',
      '2.3 Functions of macronutrients',
      '2.4 Digestion of macronutrients',
      '2.5 Energy metabolism',
      '2.6 Macronutrient deficiencies (Marasmus, Kwashiorkor, Marasmic kwashiorkor)',
    ],
  },
  {
    sequence: 3,
    code: 'LO3',
    title: 'Apply knowledge of micronutrients',
    theory_hours: 0,
    practical_hours: 0,
    total_hours: 15,
    competence:
      'Identify classes, food sources, functions, and deficiencies of micronutrients.',
    theory_objectives: [
      'Classes of micronutrients are identified as per UNICEF Food-based dietary guideline',
      'Food sources for specific categories of micronutrients are identified as per UNICEF Food-based dietary guideline',
      'Micronutrient functions are determined as per Kenya National Clinical Nutrition and Dietetics Reference Manual',
      'Micronutrients deficiencies are described as per IMAM guideline',
    ],
    theory_content: [
      {
        code: '3.1',
        heading: 'Classes of micronutrients',
        details: [
          '3.1.1 Vitamins (Water soluble vitamins; Fat soluble vitamins)',
          '3.1.2 Minerals (Macro minerals; Micro minerals)',
        ],
      },
      { code: '3.2', heading: 'Food sources of micronutrients', details: [] },
      { code: '3.3', heading: 'Functions of micronutrients', details: [] },
      {
        code: '3.4',
        heading: 'Micronutrients deficiencies',
        details: [
          '3.4.1 Anaemia',
          '3.4.2 Goitre',
          '3.4.3 Beriberi',
          '3.4.4 Pellagra',
          '3.4.5 Scurvy',
          '3.4.6 Vitamin A deficiencies',
          '3.4.7 Vitamin D deficiencies',
        ],
      },
    ],
    practical_objectives: [
      'Identify classes of micronutrients as per UNICEF Food-based dietary guidelines',
      'Identify micronutrient deficiencies as per IMAM guidelines',
    ],
    practical_content: [],
    summary_content_items: [
      '3.1 Classes of micronutrients — Vitamins (Water soluble, Fat soluble) & Minerals (Macro, Micro)',
      '3.2 Food sources of micronutrients',
      '3.3 Functions of micronutrients',
      '3.4 Micronutrients deficiencies (Anaemia, Goitre, Beriberi, Pellagra, Scurvy, Vitamin A deficiencies, Vitamin D deficiencies)',
    ],
  },
  {
    sequence: 4,
    code: 'LO4',
    title: 'Apply knowledge of socio-cultural and behavioral perspectives in nutrition',
    theory_hours: 0,
    practical_hours: 0,
    total_hours: 15,
    competence:
      'Identify social factors, cultural aspects, and behavioural traits influencing nutrition.',
    theory_objectives: [
      'Social factors in nutrition are identified as per Kenya Demographic and Health Survey (KDHS)',
      'Cultural aspects in nutrition are identified as per KDHS',
      'Behavioural traits in nutrition are identified as per KDHS',
    ],
    theory_content: [
      {
        code: '4.1',
        heading: 'Social factors in nutrition',
        details: [
          '4.1.1 Social class',
          '4.1.2 Socio-economic aspects',
          '4.1.3 Knowledge and attitude',
          '4.1.4 Religion',
        ],
      },
      {
        code: '4.2',
        heading: 'Cultural aspects in nutrition',
        details: [
          '4.2.1 Cultural notions',
          '4.2.2 Food taboos',
          '4.2.3 Food myths and misconceptions',
        ],
      },
      {
        code: '4.3',
        heading: 'Behavioral traits in nutrition',
        details: [
          '4.3.1 Personality traits',
          '4.3.2 Lifestyle changes',
          '4.3.3 Emotional',
          '4.3.4 Personal preferences',
          '4.3.5 Environment',
        ],
      },
    ],
    practical_objectives: [
      'Determine social, cultural and behavioural perspectives in nutrition as per work procedure',
    ],
    practical_content: [],
    summary_content_items: [
      '4.1 Social factors in nutrition (Social class, Socio-economic aspects, Knowledge and attitude, Religion)',
      '4.2 Cultural aspects in nutrition (Cultural notions, Food taboos, Food myths and misconceptions)',
      '4.3 Behavioral traits in nutrition (Personality traits, Lifestyle changes, Emotional, Personal preferences, Environment)',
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
        name: 'Nutrition and Dietetics Level 5/6 (TVET CDACC 2025)',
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
          'This unit describes competencies required to apply principles of human nutrition. It includes applying knowledge of nutrition, applying knowledge of macronutrients and micronutrients, and applying knowledge of socio-cultural and behavioural perspectives in nutrition. (Integrates orientation to the field of nutrition and dietetics; equivalent to TVET CDACC Level 5: 0915 454 02 A / MED/CU/NUD/CC/01/5/MA, 80 Hours.)',
        general_objectives: [
          'Apply knowledge of nutrition',
          'Apply knowledge of macronutrients',
          'Apply knowledge of micronutrients',
          'Apply knowledge of socio-cultural and behavioral perspectives in nutrition',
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
          'Reference: Kenya National Clinical Nutrition and Dietetic Reference Manual',
          "Reference: United Nations Children's Fund (UNICEF) Food-based Dietary Guidelines",
          'Reference: Integrated Management of Acute Malnutrition (IMAM) Guideline',
          'Reference: Kenya Demographic and Health Survey (KDHS)',
        ],
        suggested_activities: [
          'Demonstration',
          'Practical',
          'Discussions',
          'Direct instruction',
          'Role play',
        ],
        suggested_evaluation_methods: [
          'Practical',
          'Portfolio of Evidence',
          'Written assessment',
          'Oral assessment',
          'Third party report',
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
    'Replaced KNEC 20.1.0 with TVET CDACC Level 5/6 (0915 551 02 A / Level 5: 0915 454 02 A, MED/CU/NUD/CC/01/5/MA) Principles of Human Nutrition integrating orientation to the field of nutrition and dietetics.';

  if (existing && existing.syllabus_unit_id !== uRow.id) {
    const { error: retireErr } = await sb
      .from('unit_syllabus_links')
      .update({
        status: 'retired',
        notes: `${existing.notes ? `${existing.notes} ` : ''}Superseded by TVET CDACC Level 5/6 (0915 551 02 A / 0915 454 02 A) Principles of Human Nutrition.`,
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
    if (linkErr) throw new Error(`Insert new CDACC link failed: ${linkErr.message}`);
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
    if (updErr) throw new Error(`Update CDACC link failed: ${updErr.message}`);
  }

  console.log(`Seeded TVET CDACC document: ${docRow.id}`);
  console.log(`Seeded unit 0915 551 02 A (Principles of Human Nutrition): ${uRow.id}`);
  console.log(`Seeded ${SUB_MODULES.length} verbatim learning outcomes (LO1-LO4).`);
  console.log(`Linked equivalence group '${group.canonical_name}' (${group.id}) -> TVET CDACC 0915 551 02 A.`);
}

main().catch((e) => {
  console.error('SEED ERROR:', e);
  process.exit(1);
});
