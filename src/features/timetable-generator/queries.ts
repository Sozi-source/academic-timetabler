import 'server-only';

import {
  cache,
} from 'react';

import {
  getAcademicPeriodById,
} from '@/features/academic-periods/queries';
import { getAuthenticatedProfile } from '@/features/auth/queries';
import type {
  AcademicPeriod,
} from '@/features/academic-periods/types';
import {
  getTimetableAvailableCohorts,
} from '@/features/cohorts/queries';
import type {
  Cohort,
} from '@/features/cohorts/types';
import {
  getTimetableAvailableRooms,
} from '@/features/rooms/queries';
import type {
  Room,
} from '@/features/rooms/types';
import {
  getTimetableEnabledAllocations,
} from '@/features/teaching-allocations/queries';
import type {
  TeachingAllocation,
} from '@/features/teaching-allocations/types';
import {
  getTimeSlotsByPeriod,
  getWorkingDaysByPeriod,
} from '@/features/timetable-calendar/queries';
import type {
  TimeSlot,
  WorkingDay,
} from '@/features/timetable-calendar/types';
import {
  getTimetableAvailableTrainers,
} from '@/features/trainers/queries';
import type {
  Trainer,
} from '@/features/trainers/types';
import {
  getTimetableAvailableUnits,
} from '@/features/units/queries';
import type {
  Unit,
} from '@/features/units/types';
import {
  createClient,
} from '@/lib/supabase/server';

import type {
  ExistingScheduledSessionRow,
  GeneratorProtectedTimetableSummary,
  TimetableGenerationRunSummary,
} from './server-types';
import type {
  PlanningConstraint,
} from './types';

export interface GeneratorSourceData {
  activeDepartmentId?: string | null;
  academicPeriod: AcademicPeriod;
  allocations: TeachingAllocation[];
  workingDays: WorkingDay[];
  timeSlots: TimeSlot[];
  trainers: Trainer[];
  trainerAvailability: GeneratorTrainerAvailability[];
  trainerUnitEligibility?: Array<{
    trainerId: string;
    unitId: string;
  }>;
  constraints: PlanningConstraint[];
  cohorts: Cohort[];
  rooms: Room[];
  units: Unit[];
  existingSessions:
    ExistingScheduledSessionRow[];
  protectedTimetable?:
    GeneratorProtectedTimetableSummary | null;
}

export const getGeneratorProtectedTimetable = cache(async (
  academicPeriodId: string,
): Promise<GeneratorProtectedTimetableSummary | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('timetable_versions')
    .select('id, version_number, status')
    .eq('academic_period_id', academicPeriodId)
    .in('status', ['under_review', 'approved', 'published'])
    .order('version_number', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(
      `Unable to load timetable editing status: ${error.message}`,
    );
  }

  if (!data) {
    return null;
  }

  return {
    id: data.id,
    versionNumber: data.version_number,
    status: data.status as GeneratorProtectedTimetableSummary['status'],
  };
});

export const getGeneratorSchedulingConstraints = cache(async (
  academicPeriodId: string,
): Promise<PlanningConstraint[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('scheduling_constraints')
    .select(`
      id,
      academic_period_id,
      subject_type,
      subject_id,
      constraint_type,
      working_day_id,
      starts_at,
      ends_at,
      priority,
      reason,
      is_active
    `)
    .eq('academic_period_id', academicPeriodId)
    .eq('is_active', true);

  if (error) {
    throw new Error(`Unable to load scheduling constraints: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    academicPeriodId: row.academic_period_id,
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    constraintType: row.constraint_type,
    workingDayId: row.working_day_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    priority: row.priority,
    reason: row.reason,
    isActive: row.is_active,
  })) as PlanningConstraint[];
});

export interface GeneratorTrainerAvailability {
  trainerId: string;
  workingDayId: string;
  timeSlotId: string;
}

export const getGeneratorTrainerAvailability = cache(async (
  academicPeriodId: string,
): Promise<GeneratorTrainerAvailability[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('trainer_availability')
    .select('trainer_id, working_day_id, time_slot_id')
    .eq('academic_period_id', academicPeriodId);

  if (error) {
    throw new Error(`Unable to load trainer availability: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    trainerId: row.trainer_id,
    workingDayId: row.working_day_id,
    timeSlotId: row.time_slot_id,
  }));
});

export const getExistingScheduledSessions =
  cache(
    async (
      academicPeriodId: string,
    ): Promise<
      ExistingScheduledSessionRow[]
    > => {
      const supabase =
        await createClient();

      const {
        data,
        error,
      } = await supabase.rpc(
        'get_scheduler_resource_bookings',
        {
          target_academic_period_id:
            academicPeriodId,
        },
      );

      if (error) {
        throw new Error(
          `Unable to load existing scheduled sessions: ${error.message}`,
        );
      }

      const {
        data: protectedIds,
        error: protectedError,
      } = await supabase.rpc(
        'get_attendance_protected_session_ids',
        {
          target_academic_period_id:
            academicPeriodId,
        },
      );

      if (protectedError) {
        throw new Error(
          `Unable to load attendance-protected sessions: ${protectedError.message}`,
        );
      }

      const attendanceProtected = new Set<string>(
        (protectedIds ?? []) as string[],
      );

      return (
        (data ?? []) as ExistingScheduledSessionRow[]
      ).map((row) => ({
        ...row,
        has_attendance:
          attendanceProtected.has(row.id),
      }));
    },
  );

export const getGeneratorSourceData =
  cache(
    async (
      academicPeriodId: string,
    ): Promise<
      GeneratorSourceData | null
    > => {
      const academicPeriod =
        await getAcademicPeriodById(
          academicPeriodId,
        );

      if (!academicPeriod) {
        return null;
      }

      const profile = await getAuthenticatedProfile();
      const supabase = await createClient();

      const [
        allocations,
        workingDays,
        timeSlots,
        trainers,
        trainerAvailability,
        trainerUnitEligibilityResult,
        constraints,
        cohorts,
        rooms,
        units,
        existingSessions,
        protectedTimetable,
      ] = await Promise.all([
        getTimetableEnabledAllocations(
          academicPeriodId,
        ),
        getWorkingDaysByPeriod(
          academicPeriodId,
        ),
        getTimeSlotsByPeriod(
          academicPeriodId,
        ),
        getTimetableAvailableTrainers(),
        getGeneratorTrainerAvailability(academicPeriodId),
        supabase
          .from('trainer_unit_eligibility')
          .select('trainer_id, unit_id'),
        getGeneratorSchedulingConstraints(academicPeriodId),
        getTimetableAvailableCohorts(),
        getTimetableAvailableRooms(),
        getTimetableAvailableUnits(),
        getExistingScheduledSessions(
          academicPeriodId,
        ),
        getGeneratorProtectedTimetable(
          academicPeriodId,
        ),
      ]);

      if (trainerUnitEligibilityResult.error) {
        throw new Error(
          `Unable to load trainer unit eligibility: ${trainerUnitEligibilityResult.error.message}`,
        );
      }

      const activeCohorts = cohorts.filter(
        (cohort) =>
          ['planned', 'active'].includes(cohort.status) &&
          cohort.isTimetableAvailable &&
          (!cohort.expectedCompletionDate ||
            cohort.expectedCompletionDate >= academicPeriod.startsOn),
      );
      const completedCohortIds = new Set(
        cohorts
          .filter(
            (cohort) =>
              !['planned', 'active'].includes(cohort.status) ||
              !cohort.isTimetableAvailable ||
              (Boolean(cohort.expectedCompletionDate) &&
                cohort.expectedCompletionDate < academicPeriod.startsOn),
          )
          .map((cohort) => cohort.id),
      );
      const activeAllocations = allocations
        .filter((allocation) => {
          if (completedCohortIds.has(allocation.cohortId)) {
            return false;
          }
          if (
            allocation.cohort &&
            (!['planned', 'active'].includes(allocation.cohort.status) ||
              !allocation.cohort.isTimetableAvailable)
          ) {
            return false;
          }
          return true;
        })
        .map((allocation) => ({
          ...allocation,
          participantCohortIds: allocation.participantCohortIds.filter(
            (participantId) => !completedCohortIds.has(participantId),
          ),
        }));

      return {
        activeDepartmentId: profile?.activeDepartmentId ?? null,
        academicPeriod,
        allocations: activeAllocations,
        workingDays,
        timeSlots,
        trainers,
        trainerAvailability,
        trainerUnitEligibility: (trainerUnitEligibilityResult.data ?? []).map(
          (row) => ({
            trainerId: row.trainer_id,
            unitId: row.unit_id,
          }),
        ),
        constraints,
        cohorts: activeCohorts,
        rooms,
        units,
        existingSessions,
        protectedTimetable,
      };
    },
  );

export const getLatestTimetableGenerationRun = cache(
  async (
    academicPeriodId: string,
  ): Promise<TimetableGenerationRunSummary | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('timetable_generation_runs')
      .select(`
        id,
        academic_period_id,
        status,
        requested_session_count,
        scheduled_session_count,
        unscheduled_session_count,
        conflict_count,
        locked_session_count,
        created_at
      `)
      .eq('academic_period_id', academicPeriodId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      if (error.code === '42P01') return null;
      throw new Error(`Unable to load the latest generation run: ${error.message}`);
    }

    if (!data) return null;

    return {
      id: data.id,
      academicPeriodId: data.academic_period_id,
      status: data.status,
      requestedSessionCount: data.requested_session_count,
      scheduledSessionCount: data.scheduled_session_count,
      unscheduledSessionCount: data.unscheduled_session_count,
      conflictCount: data.conflict_count,
      lockedSessionCount: data.locked_session_count,
      createdAt: data.created_at,
    } as TimetableGenerationRunSummary;
  },
);
