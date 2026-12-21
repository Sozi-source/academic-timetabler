import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getAuthenticatedProfile } from '@/features/auth/queries';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const payloadSchema = z.object({
  periodId: z.string().uuid(),
  open: z.boolean(),
  component: z.enum(['cat', 'exam', 'all']).default('all'),
});

const PROVISION_CONCURRENCY = 5;

async function provisionUnitsWithBoundedConcurrency(
  admin: ReturnType<typeof createAdminClient>,
  periodId: string,
  unitIds: string[],
) {
  let cursor = 0;
  const workerCount = Math.min(PROVISION_CONCURRENCY, unitIds.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < unitIds.length) {
        const currentIndex = cursor;
        cursor += 1;
        const unitId = unitIds[currentIndex];
        if (!unitId) continue;
        const { error } = await admin.rpc('ensure_unit_markbook_ready', {
          p_academic_period_id: periodId,
          p_unit_id: unitId,
        });
        if (error) {
          console.error('[department-marks-entry] ensure_unit_markbook_ready failed', {
            periodId,
            unitId,
            code: error.code,
            message: error.message,
          });
        }
      }
    }),
  );
}

export async function POST(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 });
  }
  if (profile.role !== 'hod' && profile.role !== 'system_admin') {
    return NextResponse.json({ message: 'HOD access is required.' }, { status: 403 });
  }
  if (!profile.activeDepartmentId) {
    return NextResponse.json({ message: 'Select an active department.' }, { status: 409 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = payloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Provide a valid academic period, component, and open status.' },
      { status: 400 },
    );
  }

  const { periodId, open, component } = parsed.data;
  const supabase = await createClient();

  // Primary path: atomic PostgreSQL RPC with phased component support.
  const { data: rpcData, error: rpcError } = await supabase.rpc('set_department_trainer_entry', {
    p_academic_period_id: periodId,
    p_should_open: open,
    p_component: component,
  });

  if (!rpcError && rpcData) {
    return NextResponse.json(rpcData, { headers: { 'Cache-Control': 'no-store' } });
  }

  if (rpcError) {
    console.error('[department-marks-entry] set_department_trainer_entry RPC failed; falling back to admin client', {
      periodId,
      open,
      component,
      code: rpcError.code,
      message: rpcError.message,
    });
  }

  // Fallback path if RPC is missing, overloaded, or pending migration push.
  const admin = createAdminClient();
  try {
    if (open) {
      const { data: registrations, error: regError } = await admin
        .from('student_unit_registrations')
        .select('unit_id,unit:units!inner(id,department_id,programme:programmes!inner(department_id))')
        .eq('academic_period_id', periodId)
        .eq('registration_status', 'registered');

      if (regError) {
        console.error('[department-marks-entry] Failed to load registrations for markbook provisioning', regError);
      }

      const unitIdsToProvision = new Set<string>();
      for (const reg of registrations ?? []) {
        const unit = Array.isArray(reg.unit) ? reg.unit[0] : reg.unit;
        const programme = unit ? (Array.isArray(unit.programme) ? unit.programme[0] : unit.programme) : null;
        const deptId = unit?.department_id || programme?.department_id;
        if (deptId === profile.activeDepartmentId && reg.unit_id) {
          unitIdsToProvision.add(reg.unit_id);
        }
      }

      await provisionUnitsWithBoundedConcurrency(admin, periodId, [...unitIdsToProvision]);
    }

    const nowIso = new Date().toISOString();
    const updatedRows: Array<{ id: string; unit_id: string | null }> = [];

    const applyBaseFilter = <
      T extends {
        eq: (column: string, value: string | boolean) => T;
        neq: (column: string, value: string) => T;
        is: (column: string, value: null) => T;
      },
    >(
      query: T,
    ) =>
      query
        .eq('department_id', profile.activeDepartmentId!)
        .eq('academic_period_id', periodId)
        .eq('title', 'Unit Markbook')
        .eq('assessment_type', 'exam')
        .neq('status', 'closed')
        .is('exam_marks_finalized_at', null);

    let missingPhasedColumns = false;

    if (component === 'all') {
      const res = await applyBaseFilter(
        admin.from('assessment_events').update({
          trainer_cat_entry_open: open,
          trainer_exam_entry_open: open,
          trainer_entry_open: open,
          updated_at: nowIso,
        }),
      ).select('id,unit_id');

      if (res.error?.code === '42703') {
        missingPhasedColumns = true;
        const legacyRes = await applyBaseFilter(
          admin.from('assessment_events').update({
            trainer_entry_open: open,
            updated_at: nowIso,
          }),
        ).select('id,unit_id');

        if (legacyRes.error) {
          return NextResponse.json({ message: legacyRes.error.message }, { status: 500 });
        }
        updatedRows.push(...(legacyRes.data ?? []));
      } else if (res.error) {
        return NextResponse.json({ message: res.error.message }, { status: 500 });
      } else {
        updatedRows.push(...(res.data ?? []));
      }
    } else if (open) {
      const updatePayload: Record<string, unknown> = {
        trainer_entry_open: true,
        updated_at: nowIso,
      };
      if (component === 'cat') {
        updatePayload.trainer_cat_entry_open = true;
      } else {
        updatePayload.trainer_exam_entry_open = true;
      }

      const res = await applyBaseFilter(
        admin.from('assessment_events').update(updatePayload),
      ).select('id,unit_id');

      if (res.error?.code === '42703') {
        return NextResponse.json(
          {
            message:
              'Database is missing phased marks entry columns (trainer_cat_entry_open / trainer_exam_entry_open). Apply migration 20261221213000_harden_department_marks_entry_rpc.sql and retry.',
          },
          { status: 409 },
        );
      }
      if (res.error) {
        return NextResponse.json({ message: res.error.message }, { status: 500 });
      }
      updatedRows.push(...(res.data ?? []));
    } else {
      // Closing a single component: keep trainer_entry_open true only if the OTHER component remains open.
      const targetColumn = component === 'cat' ? 'trainer_cat_entry_open' : 'trainer_exam_entry_open';
      const otherColumn = component === 'cat' ? 'trainer_exam_entry_open' : 'trainer_cat_entry_open';

      const keepOpenRes = await applyBaseFilter(
        admin.from('assessment_events').update({
          [targetColumn]: false,
          trainer_entry_open: true,
          updated_at: nowIso,
        }),
      )
        .eq(otherColumn, true)
        .select('id,unit_id');

      if (keepOpenRes.error?.code === '42703') {
        return NextResponse.json(
          {
            message:
              'Database is missing phased marks entry columns (trainer_cat_entry_open / trainer_exam_entry_open). Apply migration 20261221213000_harden_department_marks_entry_rpc.sql and retry.',
          },
          { status: 409 },
        );
      }
      if (keepOpenRes.error) {
        return NextResponse.json({ message: keepOpenRes.error.message }, { status: 500 });
      }

      const closeBothRes = await applyBaseFilter(
        admin.from('assessment_events').update({
          [targetColumn]: false,
          trainer_entry_open: false,
          updated_at: nowIso,
        }),
      )
        .eq(otherColumn, false)
        .select('id,unit_id');

      if (closeBothRes.error) {
        return NextResponse.json({ message: closeBothRes.error.message }, { status: 500 });
      }

      updatedRows.push(...(keepOpenRes.data ?? []), ...(closeBothRes.data ?? []));
    }

    if (!open && component === 'all' && updatedRows.length > 0) {
      const unitIds = [...new Set(updatedRows.map((row) => row.unit_id).filter((id): id is string => Boolean(id)))];
      await provisionUnitsWithBoundedConcurrency(admin, periodId, unitIds);
    }

    return NextResponse.json(
      {
        success: true,
        open,
        component,
        updatedCount: updatedRows.length,
        fallbackUsed: true,
        ...(missingPhasedColumns ? { missingPhasedColumns: true } : {}),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (cause) {
    console.error('[department-marks-entry] Unexpected fallback error', cause);
    return NextResponse.json(
      {
        message: cause instanceof Error ? cause.message : 'Could not update marks entry status.',
      },
      { status: 500 },
    );
  }
}
