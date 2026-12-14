'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { z } from 'zod';

import { requireTrainerAccess } from '@/features/auth/authorization';
import { createClient } from '@/lib/supabase/server';

import { WORKING_PERIOD_COOKIE_NAME } from './selection';

const periodIdSchema = z.uuid();

function isMissingWorkingPeriodRpcError(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  return (
    error.code === '42883' ||
    error.code === 'PGRST202' ||
    error.code === '42703' ||
    message.includes('set_active_working_period') ||
    message.includes('active_academic_period_id')
  );
}

export async function setWorkingAcademicPeriodAction(
  periodId: string | null,
): Promise<{
  ok: true;
  periodId: string | null;
  message?: never;
} | {
  ok: false;
  message: string;
}> {
  await requireTrainerAccess();

  let validatedId: string | null = null;
  if (periodId !== null && periodId.trim() !== '') {
    const parsed = periodIdSchema.safeParse(periodId.trim());
    if (!parsed.success) {
      return { ok: false, message: 'Invalid Academic Period identifier.' };
    }
    validatedId = parsed.data;
  }

  const supabase = await createClient();

  if (validatedId) {
    const { data: period, error: periodError } = await supabase
      .from('academic_periods')
      .select('id, status')
      .eq('id', validatedId)
      .maybeSingle();

    if (periodError) {
      return {
        ok: false,
        message: `Unable to verify the selected semester: ${periodError.message}`,
      };
    }

    if (!period) {
      return { ok: false, message: 'The selected semester no longer exists.' };
    }

    if (period.status === 'archived') {
      return {
        ok: false,
        message: 'Archived semesters cannot be selected as a working semester.',
      };
    }
  }

  const cookieStore = await cookies();
  if (validatedId) {
    cookieStore.set(WORKING_PERIOD_COOKIE_NAME, validatedId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
      secure: process.env.NODE_ENV === 'production',
    });
  } else {
    cookieStore.delete(WORKING_PERIOD_COOKIE_NAME);
  }

  const { error: rpcError } = await supabase.rpc('set_active_working_period', {
    p_period_id: validatedId,
  });

  if (rpcError && !isMissingWorkingPeriodRpcError(rpcError)) {
    return {
      ok: false,
      message: `Unable to persist working semester: ${rpcError.message}`,
    };
  }

  revalidatePath('/', 'layout');
  revalidatePath('/staff', 'layout');
  revalidatePath('/timetable', 'layout');
  revalidatePath('/teaching-documents', 'layout');
  revalidatePath('/students/unit-registration');
  revalidatePath('/assessment');
  revalidatePath('/operations');

  return { ok: true, periodId: validatedId };
}
