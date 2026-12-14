import { beforeEach, describe, expect, it, vi } from 'vitest';

let mockCookiePeriodId: string | undefined;
let mockCookieThrows = false;
let mockProfilePeriodRow: { active_academic_period_id: string | null } | null = null;
let mockProfileError: { message: string; code?: string } | null = null;

interface RecordedDocQuery {
  table: string;
  filters: Array<[string, unknown]>;
}

const recordedDocQueries: RecordedDocQuery[] = [];
const mockPeriodActivityRows = new Map<string, Array<Record<string, unknown>>>();
let mockDefaultActivityRows: Array<Record<string, unknown>> = [];

vi.mock('next/headers', () => ({
  cookies: async () => {
    if (mockCookieThrows) {
      throw new Error('Request cookies unavailable outside request scope');
    }
    return {
      get: (name: string) =>
        name === 'ap_working_period_id' && mockCookiePeriodId
          ? { value: mockCookiePeriodId }
          : undefined,
    };
  },
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: null }, error: null }),
    },
    from: (table: string) => {
      if (table === 'profiles') {
        const chain: Record<string, unknown> = {
          select: () => chain,
          eq: () => chain,
          maybeSingle: async () => ({
            data: mockProfilePeriodRow,
            error: mockProfileError,
          }),
        };
        return chain;
      }

      const filters: Array<[string, unknown]> = [];
      const resolveCount = () => {
        recordedDocQueries.push({ table, filters: [...filters] });
        if (table === 'teaching_document_templates') {
          return { count: 14, error: null };
        }
        const periodFilter = filters.find(([col]) => col === 'academic_period_id')?.[1];
        const statusFilter = filters.find(([col]) => col === 'status')?.[1];
        if (periodFilter === 'period-planned') {
          return { count: statusFilter === 'submitted' ? 1 : 3, error: null };
        }
        if (periodFilter === 'period-active') {
          return { count: statusFilter === 'submitted' ? 4 : 11, error: null };
        }
        return { count: statusFilter === 'submitted' ? 5 : 14, error: null };
      };

      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: (column: string, value: unknown) => {
          filters.push([column, value]);
          return chain;
        },
        then: (
          resolve: (value: { count: number; error: null }) => void,
        ) => Promise.resolve(resolveCount()).then(resolve),
      };
      return chain;
    },
  }),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      if (table === 'academic_periods') {
        const chain: Record<string, unknown> = {
          select: () => chain,
          eq: () => chain,
          maybeSingle: async () => ({
            data: { id: 'period-active' },
            error: null,
          }),
        };
        return chain;
      }

      if (table === 'semester_program_activities') {
        let eqPeriodId: string | null = null;
        let isDefault = false;
        const chain: Record<string, unknown> = {
          select: () => chain,
          eq: (col: string, val: string) => {
            if (col === 'academic_period_id') {
              eqPeriodId = val;
            }
            return chain;
          },
          is: (col: string, val: unknown) => {
            if (col === 'academic_period_id' && val === null) {
              isDefault = true;
            }
            return chain;
          },
          order: async () => {
            if (eqPeriodId) {
              return {
                data: mockPeriodActivityRows.get(eqPeriodId) ?? [],
                error: null,
              };
            }
            if (isDefault) {
              return {
                data: mockDefaultActivityRows,
                error: null,
              };
            }
            return { data: [], error: null };
          },
        };
        return chain;
      }

      return {};
    },
  }),
}));

describe('Phase 2 & 3 working semester scoping helpers', () => {
  beforeEach(() => {
    mockCookiePeriodId = undefined;
    mockCookieThrows = false;
    mockProfilePeriodRow = null;
    mockProfileError = null;
    recordedDocQueries.length = 0;
    mockPeriodActivityRows.clear();
    mockDefaultActivityRows = [];
  });

  it('prefers cookie working semester, falls back to profile, and handles missing columns gracefully', async () => {
    const { getPreferredWorkingPeriodId } = await import(
      '@/features/academic-periods/working-period-queries'
    );

    mockCookiePeriodId = 'period-cookie';
    mockProfilePeriodRow = { active_academic_period_id: 'period-db' };
    await expect(getPreferredWorkingPeriodId('prof-cookie')).resolves.toBe(
      'period-cookie',
    );

    mockCookiePeriodId = undefined;
    mockCookieThrows = true;
    mockProfilePeriodRow = { active_academic_period_id: 'period-db' };
    await expect(getPreferredWorkingPeriodId('prof-db')).resolves.toBe('period-db');

    mockProfilePeriodRow = null;
    mockProfileError = {
      message: 'column profiles.active_academic_period_id does not exist',
      code: '42703',
    };
    await expect(getPreferredWorkingPeriodId('prof-missing-col')).resolves.toBeNull();
  });

  it('scopes semester program of activities and milestone mapping to the requested period', async () => {
    const {
      getSemesterProgramOfActivitiesInfo,
      mapProgramOfActivitiesToMilestones,
    } = await import('@/features/teaching-documents/program-of-activities/queries');

    mockPeriodActivityRows.set('period-custom-may', [
      {
        id: 'act-cat',
        academic_period_id: 'period-custom-may',
        week_number: 6,
        activity_type: 'cat',
        title: 'Midterm CAT',
        description: 'CAT held in week 6',
        is_teaching_week: true,
        learning_outcomes: 'Evaluate early progress',
        learning_activities: 'Written CAT',
        assessment_remarks: 'Week 6 Midterm CAT',
      },
      {
        id: 'act-exam',
        academic_period_id: 'period-custom-may',
        week_number: 13,
        activity_type: 'exam',
        title: 'Final Exam',
        description: 'End term examination',
        is_teaching_week: false,
        learning_outcomes: 'Comprehensive assessment',
        learning_activities: 'Final Exam',
        assessment_remarks: 'Week 13 Final Assessment',
      },
    ]);

    const customInfo = await getSemesterProgramOfActivitiesInfo('period-custom-may');
    expect(customInfo.source).toBe('period');
    expect(customInfo.activities).toHaveLength(2);
    expect(mapProgramOfActivitiesToMilestones(customInfo.activities)).toEqual({
      catWeek: 6,
      examWeek: 13,
      catRemarks: 'Week 6 Midterm CAT',
      examRemarks: 'Week 13 Final Assessment',
    });

    const defaultInfo = await getSemesterProgramOfActivitiesInfo('period-empty');
    expect(defaultInfo.source).toBe('default');
    expect(defaultInfo.activities.length).toBeGreaterThan(0);
  });

  it('scopes teaching-document overview counts strictly to the selected academicPeriodId', async () => {
    const { getTeachingDocumentAdminCounts } = await import(
      '@/features/teaching-documents/queries'
    );

    const plannedCounts = await getTeachingDocumentAdminCounts('period-planned');
    expect(plannedCounts).toEqual({
      activeTemplates: 14,
      documents: 3,
      submitted: 1,
    });

    expect(recordedDocQueries).toEqual([
      { table: 'teaching_document_templates', filters: [['status', 'active']] },
      { table: 'teaching_documents', filters: [['academic_period_id', 'period-planned']] },
      {
        table: 'teaching_documents',
        filters: [
          ['status', 'submitted'],
          ['academic_period_id', 'period-planned'],
        ],
      },
    ]);
  });
});
