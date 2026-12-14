import 'server-only';

import { cookies } from 'next/headers';
import { cache } from 'react';

import { getAuthenticatedProfile } from '@/features/auth/queries';
import { createClient } from '@/lib/supabase/server';

import { getAcademicPeriods } from './queries';
import {
  isTimetableMutationAllowedStatus,
  isWorkingSelectablePeriod,
  resolveWorkingAcademicPeriodId,
  sortWorkingAcademicPeriods,
  WORKING_PERIOD_COOKIE_NAME,
} from './selection';
import type {
  WorkingAcademicPeriodContext,
  WorkingAcademicPeriodSummary,
} from './working-period-types';

function isMissingWorkingPeriodColumnError(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) return false;
  const message = (error.message ?? '').toLowerCase();
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    message.includes('active_academic_period_id')
  );
}

async function readWorkingPeriodCookie(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(WORKING_PERIOD_COOKIE_NAME)?.value ?? null;
  } catch {
    // Outside a Next.js request scope (e.g., Vitest server-component render tests)
    return null;
  }
}

async function getProfileWorkingPeriodId(
  profileId: string,
): Promise<string | null> {
  try {
    const supabase = await createClient();
    const query = supabase
      .from('profiles')
      .select('active_academic_period_id')
      .eq('id', profileId);

    if (typeof query.maybeSingle !== 'function') {
      return null;
    }

    const { data, error } = await query.maybeSingle<{
      active_academic_period_id: string | null;
    }>();

    if (error) {
      if (isMissingWorkingPeriodColumnError(error)) {
        return null;
      }
      throw new Error(`Unable to load working semester preference: ${error.message}`);
    }

    return data?.active_academic_period_id ?? null;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith('Unable to load working semester preference:')
    ) {
      throw error;
    }
    return null;
  }
}

export const getPreferredWorkingPeriodId = cache(
  async (profileId?: string | null): Promise<string | null> => {
    const cookiePeriodId = await readWorkingPeriodCookie();
    if (cookiePeriodId?.trim()) {
      return cookiePeriodId.trim();
    }

    if (profileId) {
      const profilePeriodId = await getProfileWorkingPeriodId(profileId);
      if (profilePeriodId?.trim()) {
        return profilePeriodId.trim();
      }
    }

    return null;
  },
);

export const getWorkingAcademicPeriodContext = cache(
  async (): Promise<WorkingAcademicPeriodContext> => {
    const [profile, allPeriods, cookiePeriodId] = await Promise.all([
      getAuthenticatedProfile(),
      getAcademicPeriods(),
      readWorkingPeriodCookie(),
    ]);

    const selectablePeriods = sortWorkingAcademicPeriods(
      allPeriods.filter((period) => isWorkingSelectablePeriod(period)),
    );

    const summaries: WorkingAcademicPeriodSummary[] = selectablePeriods.map(
      (period) => ({
        id: period.id,
        code: period.code,
        name: period.name,
        status: period.status,
        startsOn: period.startsOn,
        endsOn: period.endsOn,
        sequenceNumber: period.sequenceNumber,
        academicYearId: period.academicYearId,
        academicYearName: period.academicYear.name,
        academicYearStartsOn: period.academicYear.startsOn,
        academicYearStatus: period.academicYear.status,
      }),
    );

    const profilePeriodId = profile
      ? await getProfileWorkingPeriodId(profile.id)
      : null;

    const workingPeriodId = resolveWorkingAcademicPeriodId({
      periods: summaries,
      cookiePeriodId,
      profilePeriodId,
    });

    const workingPeriod =
      summaries.find((period) => period.id === workingPeriodId) ?? null;
    const livePeriod =
      summaries.find((period) => period.status === 'active') ?? null;

    const isNonLiveWorkingPeriod = Boolean(
      workingPeriod &&
        (!livePeriod || workingPeriod.id !== livePeriod.id),
    );
    const isReadOnlyPeriod = Boolean(
      workingPeriod && !isTimetableMutationAllowedStatus(workingPeriod.status),
    );

    return {
      periods: summaries,
      workingPeriod,
      livePeriod,
      isNonLiveWorkingPeriod,
      isReadOnlyPeriod,
    };
  },
);
