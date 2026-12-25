/**
 * Idempotent Seeder: Verbatim KNEC Diploma in Nutrition & Dietetics Syllabus
 *
 * Reads `Curriculum/extracted/parsed-diploma-syllabus.json` and populates:
 *   - syllabus_documents
 *   - syllabus_units (43 verbatim units, preserving missing/OCR page flags)
 *   - syllabus_sub_modules (exact T/P hours, C, T0, T1..Tn, P0, P1..Pn)
 *   - unit_syllabus_links (explicit links via existing unit_equivalence_groups,
 *     supporting sub_module_codes slices for split units like Chemistry/Physics
 *     and Communicable/Non-Communicable Diseases)
 *
 * Run: node scripts/seed-diploma-syllabus.mjs
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const ROOT = process.cwd();
const JSON_PATH = path.join(ROOT, 'Curriculum', 'extracted', 'parsed-diploma-syllabus.json');
const ENV_PATH = path.join(ROOT, '.env.local');

function readEnv(key) {
  if (process.env[key]) return process.env[key];
  if (!fs.existsSync(ENV_PATH)) return '';
  const text = fs.readFileSync(ENV_PATH, 'utf8');
  const m = text.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
}

const CHEM_CODES = Array.from({ length: 21 }, (_, i) => `8.1.${String(i + 1).padStart(2, '0')}`);
const PHYS_CODES = Array.from({ length: 11 }, (_, i) => `8.1.${String(i + 22).padStart(2, '0')}`);

// Explicit, audited mapping: equivalence_group.canonical_key -> { code, subModules?, note? }
const GROUP_TO_SYLLABUS = {
  // Module I (shared Diploma + Certificate + Common units)
  'ict': { code: '3.1.0' },
  'ict digital literacy': { code: '3.1.0' },
  'entrepreneurship': { code: '4.1.0' },
  'communication skills': { code: '5.1.0' },
  'life skills': { code: '6.1.0' },
  'basic mathematics': { code: '7.1.0' },
  'basic mathematics numeracy skills': { code: '7.1.0' },
  'applied physical sciences i chemistry': { code: '8.1.0', subModules: CHEM_CODES, note: 'Chemistry slice (8.1.01–8.1.21) of 8.1.0 Physical Science' },
  'nutrition physical sciences i': { code: '8.1.0', subModules: CHEM_CODES, note: 'Chemistry slice (8.1.01–8.1.21) of 8.1.0 Physical Science' },
  'applied physical sciences ii physics': { code: '8.1.0', subModules: PHYS_CODES, note: 'Physics slice (8.1.22–8.1.32) of 8.1.0 Physical Science' },
  'nutrition physical science ii': { code: '8.1.0', subModules: PHYS_CODES, note: 'Physics slice (8.1.22–8.1.32) of 8.1.0 Physical Science' },
  'human anatomy and physiology': { code: '9.1.0' },
  'hiv aids management': { code: '10.1.0' },
  'introduction to nutrition and dietetics': { code: '11.1.0' },
  'food safety and hygiene': { code: '12.1.0' },
  'food production for invalids and convalescents': { code: '13.1.0' },
  'meal planning management and service': { code: '14.1.0' },
  'nutrition anthropology': { code: '15.1.0' },
  'diet therapy i': { code: '16.1.0' },
  'maternal and child nutrition': { code: '17.1.0' },
  'nutrition in hiv and aids': { code: '18.1.0' },
  'legal aspects in nutrition and dietetics': { code: '19.1.0' },
  // 'principles of human nutrition' intentionally managed by scripts/seed-cdacc-phn-syllabus.mjs
  // (replaced KNEC 20.1.0 with TVET CDACC Level 5/6 0915 551 02 A / 0915 454 02 A).
  'industrial attachment i': { code: '21.1.0' },
  'industrial attachment clinical setting': { code: '21.1.0' },

  // Module II
  'introduction to microbiology': { code: '22.2.0', note: 'Source pages 237–247 extracted via local WinOCR; verify against physical book.' },
  'diet therapy ii': { code: '23.2.0' },
  'principles of food processing and preservation': { code: '24.2.0' },
  'introduction to biostatistics': { code: '25.2.0', note: 'Source pages 267–281 extracted via local WinOCR; verify against physical book.' },
  'biochemistry i': { code: '26.2.0', note: 'Renamed/aligned to Nutritional Biochemistry (26.2.0 Basic Biochemistry).' },
  'biochemistry ii': { code: '26.2.0', note: 'Mapped to 26.2.0 Basic Biochemistry (Nutritional Biochemistry) per HOD direction — no separate Biochemistry II in KNEC curriculum.' },
  'nutritional biochemistry': { code: '26.2.0', note: '26.2.0 Basic Biochemistry (Nutritional Biochemistry).' },
  'nutrition in the lifespan': { code: '27.2.0' },
  'principles of nutrition and behaviour': { code: '28.2.0' },
  'introduction to behavioral science': { code: '28.2.0' },
  'introduction to primary health care': { code: '29.2.0' },
  'first aid': { code: '30.2.0' },
  'research methods': { code: '32.2.0' },

  // Module III
  'food microbiology and parasitology': { code: '34.3.0' },
  'communicable diseases': { code: '35.3.0', subModules: ['35.3.01', '35.3.04'], note: 'Communicable Diseases slice (35.3.01, 35.3.04) of 35.3.0' },
  'non communicable diseases': { code: '35.3.0', subModules: ['35.3.02', '35.3.03', '35.3.04'], note: 'Non-Communicable Diseases slice (35.3.02, 35.3.03, 35.3.04) of 35.3.0' },
  'food security': { code: '36.3.0' },
  'nutrition education and counselling': { code: '37.3.0' },
  'diet therapy iii': { code: '38.3.0' },
  'nutrition epidemiology': { code: '39.3.0' },
  'nutrition in emergencies': { code: '40.3.0' },
  'community partnership skills': { code: '41.3.0' },
  'nutrition assessment and surveillance': { code: '42.3.0' },
  'product development marketing and sales': { code: '43.3.0' },
  'industrial organization and management': { code: '44.3.0' },
  'trade project': { code: '45.3.0' },
  'trade project business plan': { code: '45.3.0', note: 'Linked to 45.3.0 Trade Project (31.2.0 Business Plan also available in syllabus_units)' },
};

// Standalone ungrouped units mapped directly by code
const DIRECT_UNIT_TO_SYLLABUS = {
  'DND 3301': { code: '33.2.0', note: 'Clinical Attachment II / Industrial Attachment II' },
};

async function main() {
  const url = readEnv('NEXT_PUBLIC_SUPABASE_URL');
  const key = readEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  if (!fs.existsSync(JSON_PATH)) throw new Error(`Missing parsed syllabus JSON: ${JSON_PATH}`);

  const payload = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
  const sb = createClient(url, key, { auth: { persistSession: false } });

  const { data: dept, error: deptErr } = await sb
    .from('departments')
    .select('id,code,name')
    .eq('code', 'HND')
    .single();
  if (deptErr || !dept) throw new Error(`Could not resolve HND department: ${deptErr?.message}`);

  // 1. Upsert syllabus_document
  const { data: docRow, error: docErr } = await sb
    .from('syllabus_documents')
    .upsert(
      {
        department_id: dept.id,
        curriculum_key: payload.curriculum_key,
        name: payload.curriculum_name,
        programme_level: 'diploma',
        examining_body: 'KNEC',
        version_number: payload.version_number ?? 1,
        status: 'active',
        source_document: payload.source_document,
        equipment_inventory: payload.nutrition_equipment ?? {},
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'department_id,curriculum_key,version_number' },
    )
    .select('id')
    .single();
  if (docErr || !docRow) throw new Error(`syllabus_documents upsert failed: ${docErr?.message}`);

  console.log(`Seeded syllabus_document: ${docRow.id} (${payload.curriculum_name})`);

  // 2. Upsert all 43 syllabus_units & their verbatim sub_modules
  const unitIdByCode = new Map();
  let subModuleTotal = 0;

  for (const u of payload.units) {
    const { data: uRow, error: uErr } = await sb
      .from('syllabus_units')
      .upsert(
        {
          syllabus_document_id: docRow.id,
          department_id: dept.id,
          syllabus_code: u.syllabus_code,
          module_number: u.module_number,
          title: u.title,
          description: u.description ?? '',
          general_objectives: u.general_objectives ?? [],
          nominal_hours: u.nominal_hours ?? 0,
          theory_hours: u.theory_hours ?? 0,
          practical_hours: u.practical_hours ?? 0,
          suggested_resources: u.suggested_resources ?? [],
          suggested_activities: u.suggested_activities ?? [],
          suggested_evaluation_methods: u.suggested_evaluation_methods ?? [],
          source_page_start: u.source_page_start ?? null,
          source_page_end: u.source_page_end ?? null,
          missing_pages: u.missing_pages ?? [],
          ocr_pages: u.ocr_pages ?? [],
          source_status: u.source_status ?? 'complete',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'syllabus_document_id,syllabus_code' },
      )
      .select('id')
      .single();
    if (uErr || !uRow) throw new Error(`syllabus_units upsert failed (${u.syllabus_code}): ${uErr?.message}`);
    unitIdByCode.set(u.syllabus_code, uRow.id);

    // Replace sub-modules cleanly for idempotency
    await sb.from('syllabus_sub_modules').delete().eq('syllabus_unit_id', uRow.id);
    if (Array.isArray(u.sub_modules) && u.sub_modules.length > 0) {
      // Deduplicate by code just in case of misprinted duplicate codes in source scan
      const seenCodes = new Set();
      const rows = [];
      for (const sm of u.sub_modules) {
        let codeKey = sm.code;
        if (seenCodes.has(codeKey)) {
          let dupIdx = 2;
          while (seenCodes.has(`${codeKey}-dup${dupIdx}`)) dupIdx++;
          codeKey = `${codeKey}-dup${dupIdx}`;
        }
        seenCodes.add(codeKey);
        rows.push({
          syllabus_unit_id: uRow.id,
          department_id: dept.id,
          sequence: sm.sequence,
          code: codeKey,
          title: sm.title || codeKey,
          theory_hours: sm.theory_hours ?? 0,
          practical_hours: sm.practical_hours ?? 0,
          total_hours: sm.total_hours ?? 0,
          competence: sm.competence ?? '',
          theory_objectives: sm.theory_objectives ?? [],
          theory_content: sm.theory_content ?? [],
          practical_objectives: sm.practical_objectives ?? [],
          practical_content: sm.practical_content ?? [],
          summary_content_items: sm.summary_content_items ?? [],
        });
      }
      const { error: smErr } = await sb.from('syllabus_sub_modules').insert(rows);
      if (smErr) throw new Error(`syllabus_sub_modules insert failed (${u.syllabus_code}): ${smErr.message}`);
      subModuleTotal += rows.length;
    }
  }

  console.log(`Seeded ${unitIdByCode.size} syllabus_units and ${subModuleTotal} verbatim syllabus_sub_modules.`);

  // 3. Link equivalence groups deterministically
  const { data: groups } = await sb
    .from('unit_equivalence_groups')
    .select('id,canonical_key,canonical_name,department_id')
    .eq('status', 'active');

  const now = new Date().toISOString();
  let linkedGroups = 0;
  const unlinkedGroups = [];

  for (const g of groups || []) {
    const spec = GROUP_TO_SYLLABUS[g.canonical_key];
    if (!spec) {
      unlinkedGroups.push(`${g.canonical_name} (${g.canonical_key})`);
      continue;
    }
    const sylUnitId = unitIdByCode.get(spec.code);
    if (!sylUnitId) {
      throw new Error(`Mapped syllabus code ${spec.code} not found for group ${g.canonical_key}`);
    }
    // Check existing active link
    const { data: existing } = await sb
      .from('unit_syllabus_links')
      .select('id')
      .eq('equivalence_group_id', g.id)
      .neq('status', 'retired')
      .maybeSingle();

    const record = {
      department_id: dept.id,
      syllabus_unit_id: sylUnitId,
      equivalence_group_id: g.id,
      unit_id: null,
      sub_module_codes: spec.subModules ?? null,
      status: 'approved',
      notes: spec.note ?? 'Seeded verbatim link from KNEC Diploma in Nutrition & Dietetics curriculum.',
      approved_at: now,
      updated_at: now,
    };

    if (existing?.id) {
      const { error } = await sb.from('unit_syllabus_links').update(record).eq('id', existing.id);
      if (error) throw new Error(`Update link failed (${g.canonical_key}): ${error.message}`);
    } else {
      const { error } = await sb.from('unit_syllabus_links').insert(record);
      if (error) throw new Error(`Insert link failed (${g.canonical_key}): ${error.message}`);
    }
    linkedGroups++;
  }

  // 4. Direct unit links for ungrouped units
  const { data: directUnits } = await sb.from('units').select('id,code,name').in('code', Object.keys(DIRECT_UNIT_TO_SYLLABUS));
  let directLinked = 0;
  for (const u of directUnits || []) {
    const spec = DIRECT_UNIT_TO_SYLLABUS[u.code];
    const sylUnitId = unitIdByCode.get(spec.code);
    if (!sylUnitId) continue;
    const { data: existing } = await sb
      .from('unit_syllabus_links')
      .select('id')
      .eq('unit_id', u.id)
      .neq('status', 'retired')
      .maybeSingle();
    const record = {
      department_id: dept.id,
      syllabus_unit_id: sylUnitId,
      equivalence_group_id: null,
      unit_id: u.id,
      sub_module_codes: null,
      status: 'approved',
      notes: spec.note,
      approved_at: now,
      updated_at: now,
    };
    if (existing?.id) {
      await sb.from('unit_syllabus_links').update(record).eq('id', existing.id);
    } else {
      await sb.from('unit_syllabus_links').insert(record);
    }
    directLinked++;
  }

  console.log(`Linked ${linkedGroups} equivalence groups + ${directLinked} standalone units.`);
  console.log(`Pending syllabus source (${unlinkedGroups.length} groups awaiting Certificate/specialized curriculum):`);
  for (const ug of unlinkedGroups) console.log(`  - ${ug}`);
}

main().catch((e) => {
  console.error('SEED ERROR:', e);
  process.exit(1);
});
