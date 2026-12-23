import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const envFile = fs.readFileSync('.env.local', 'utf8');
for (const line of envFile.split('\n')) {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    const key = match[1];
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    if (!process.env[key]) process.env[key] = value.trim();
  }
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);

async function resolveLinkForCode(code: string) {
  const { data: unit } = await supabase
    .from('units')
    .select('id, code, name')
    .eq('code', code)
    .single();
  if (!unit) return null;

  const { data: member } = await supabase
    .from('unit_equivalence_members')
    .select('equivalence_group_id')
    .eq('unit_id', unit.id)
    .eq('status', 'approved')
    .maybeSingle();

  const { data: link } = member?.equivalence_group_id
    ? await supabase
        .from('unit_syllabus_links')
        .select('syllabus_unit_id, status')
        .eq('equivalence_group_id', member.equivalence_group_id)
        .eq('status', 'approved')
        .maybeSingle()
    : { data: null };

  if (!link) return { unit, syllabus: null };

  const { data: syl } = await supabase
    .from('syllabus_units')
    .select('syllabus_code, title')
    .eq('id', link.syllabus_unit_id)
    .single();

  return { unit, syllabus: syl };
}

describe('Authoritative Syllabus Resolution — Food Science vs Diet Therapy', { timeout: 60000 }, () => {
  it('leaves Certificate-only Food Science (CHN 1202) explicitly unlinked until Certificate syllabus is uploaded', async () => {
    const result = await resolveLinkForCode('CHN 1202');
    expect(result?.unit.name).toContain('Food Science');
    expect(result?.syllabus).toBeNull();
  });

  it('leaves Certificate-only Food Science (CND 2106) explicitly unlinked until Certificate syllabus is uploaded', async () => {
    const result = await resolveLinkForCode('CND 2106');
    expect(result?.unit.name).toContain('Food Science');
    expect(result?.syllabus).toBeNull();
  });

  it('links CHN 1301 (Diet Therapy I) deterministically to KNEC 16.1.0 with zero Food Science contamination', async () => {
    const result = await resolveLinkForCode('CHN 1301');
    expect(result?.syllabus?.syllabus_code).toBe('16.1.0');
    expect(result?.syllabus?.title.toLowerCase()).toContain('diet therapy');
    expect(result?.syllabus?.title.toLowerCase()).not.toContain('food science');
  });
});
