import 'server-only';

import { cache } from 'react';

import { getAuthenticatedProfile } from '@/features/auth/queries';
import { getTimetableEnabledAllocations } from '@/features/teaching-allocations/queries';
import { createClient } from '@/lib/supabase/server';

import { loadParticipantResolver } from './participant-integrity';
import type { EditorData, EditorSession } from './types';

type Relation<T> = T | T[] | null;
function first<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export const getTimetableEditorData = cache(async (
  academicPeriodId: string,
): Promise<EditorData> => {
  const supabase = await createClient();

  const participantResolver = await loadParticipantResolver(supabase, academicPeriodId);

  const [
    profile,
    periodResult,
    sessionResult,
    timetableAllocations,
    dayResult,
    slotResult,
    roomResult,
    cohortResult,
    trainerResult,
    workloadResult,
    equivalenceResult,
  ] = await Promise.all([
    getAuthenticatedProfile(),
    supabase
      .from('academic_periods')
      .select('id, starts_on')
      .eq('id', academicPeriodId)
      .maybeSingle(),
    supabase
      .from('scheduled_sessions')
      .select(`
        id,
        teaching_allocation_id,
        academic_period_id,
        unit_id,
        working_day_id,
        start_time_slot_id,
        end_time_slot_id,
        room_id,
        status,
        source,
        conflict_state,
        is_locked,
        notes,
        session_number,
        participant_cohort_ids,
        combined_cohort_size,
        cohorts ( id, code, name, actual_size, status, is_timetable_available, expected_completion_date ),
        units ( name, code ),
        trainers ( id, full_name, staff_number, normal_weekly_hours ),
        rooms ( name, code )
      `)
      .eq('academic_period_id', academicPeriodId)
      .in('status', ['draft', 'confirmed', 'locked'])
      .order('session_number'),
    getTimetableEnabledAllocations(academicPeriodId),
    supabase
      .from('working_days')
      .select('id, day_of_week, sequence_number')
      .eq('academic_period_id', academicPeriodId)
      .eq('is_enabled', true)
      .order('sequence_number'),
    supabase
      .from('time_slots')
      .select('id, name, starts_at, ends_at, sequence_number')
      .eq('academic_period_id', academicPeriodId)
      .eq('is_enabled', true)
      .eq('slot_type', 'teaching')
      .order('sequence_number'),
    supabase
      .from('rooms')
      .select('id, code, name, capacity')
      .eq('is_active', true)
      .eq('is_timetable_available', true)
      .order('code'),
    supabase
      .from('cohorts')
      .select('id, code, name, actual_size, status, is_timetable_available, expected_completion_date')
      .order('code'),
    supabase
      .from('trainers')
      .select('id, full_name, staff_number, home_department, department_id, normal_weekly_hours, workload_role')
      .eq('is_active', true)
      .eq('is_timetable_available', true)
      .order('full_name'),
    supabase.rpc('get_institution_trainer_workloads', {
      target_academic_period_id: academicPeriodId,
    }),
    supabase
      .from('unit_equivalence_members')
      .select('unit_id, equivalence_group_id')
      .eq('status', 'approved'),
  ]);

  const failure = periodResult.error
    ?? sessionResult.error
    ?? dayResult.error
    ?? slotResult.error
    ?? roomResult.error
    ?? cohortResult.error
    ?? trainerResult.error
    ?? workloadResult.error
    ?? equivalenceResult.error;
  if (failure) {
    throw new Error(`Unable to load the timetable editor: ${failure.message}`);
  }

  const periodStartsOn = periodResult.data?.starts_on ?? null;
  const isCohortActiveForPeriod = (cohortRow: {
    status?: string | null;
    is_timetable_available?: boolean | null;
    expected_completion_date?: string | null;
  }) => {
    if (cohortRow.status && !['planned', 'active'].includes(cohortRow.status)) {
      return false;
    }
    if (cohortRow.is_timetable_available === false) {
      return false;
    }
    if (
      periodStartsOn &&
      cohortRow.expected_completion_date &&
      cohortRow.expected_completion_date < periodStartsOn
    ) {
      return false;
    }
    return true;
  };

  const activeCohortRows = (cohortResult.data ?? []).filter(isCohortActiveForPeriod);
  const cohortDirectory = new Map(
    activeCohortRows.map((cohort) => [cohort.id, cohort]),
  );

  const activeSessionRows = (sessionResult.data ?? []).filter((row) => {
    const cohort = first(row.cohorts as Relation<{
      id: string;
      code: string;
      name: string;
      actual_size: number;
      status?: string | null;
      is_timetable_available?: boolean | null;
      expected_completion_date?: string | null;
    }>);
    return !cohort || isCohortActiveForPeriod(cohort);
  });

  const sessions: EditorSession[] = activeSessionRows.map((row) => {
    const cohort = first(row.cohorts as Relation<{
      id: string;
      code: string;
      name: string;
      actual_size: number;
    }>);
    const unit = first(row.units as Relation<{ name: string; code: string }>);
    const trainer = first(row.trainers as Relation<{ id: string; full_name: string; staff_number: string | null; normal_weekly_hours: number | string }>);
    const room = first(row.rooms as Relation<{ name: string; code: string }>);

    const storedParticipantIds = Array.from(new Set([
      ...((row.participant_cohort_ids as string[] | null) ?? []),
      ...(cohort?.id ? [cohort.id] : []),
    ]));
    // Ignore cohorts that no longer hold a live unit offering for this shared class —
    // a stale entry here is reported to the HOD as a phantom "cohort already has" clash.
    const participantIds = cohort?.id
      ? participantResolver.sanitize(
          cohort.id,
          participantResolver.offeringIdForAllocation(row.teaching_allocation_id),
          storedParticipantIds,
        )
      : storedParticipantIds;
    const participantCohorts = participantIds
      .map((id) => cohortDirectory.get(id))
      .filter((participant): participant is NonNullable<typeof participant> =>
        Boolean(participant),
      )
      .map((participant) => ({
        id: participant.id,
        code: participant.code,
        name: participant.name,
      }));

    return {
      id: row.id,
      academicPeriodId: row.academic_period_id,
      workingDayId: row.working_day_id,
      startTimeSlotId: row.start_time_slot_id,
      endTimeSlotId: row.end_time_slot_id,
      roomId: row.room_id,
      status: row.status,
      source: row.source,
      conflictState: row.conflict_state,
      isLocked: row.is_locked,
      notes: row.notes,
      sessionNumber: row.session_number,
      cohortCode: cohort?.code ?? 'Unknown cohort',
      cohortName: cohort?.name ?? 'Unknown cohort',
      cohortSize: Number(row.combined_cohort_size) || cohort?.actual_size || 0,
      participantCohorts,
      unitName: unit?.name ?? 'Unknown unit',
      unitCode: unit?.code ?? '—',
      trainerId: trainer?.id ?? null,
      trainerName: trainer?.full_name ?? 'Unassigned trainer',
      trainerStaffNumber: trainer?.staff_number ?? null,
      trainerTargetHours: trainer ? Number(trainer.normal_weekly_hours) : 0,
      roomName: room?.name ?? 'No room assigned',
      roomCode: room?.code ?? null,
    };
  });

  const workloads = new Map<string, number>(
    (workloadResult.data ?? []).map((w: any) => [w.trainer_id, Number(w.allocated_hours)]),
  );

  const activeTimetableAllocations = timetableAllocations.filter((allocation) => {
    if (
      allocation.cohort &&
      (!['planned', 'active'].includes(allocation.cohort.status) ||
        !allocation.cohort.isTimetableAvailable)
    ) {
      return false;
    }
    return cohortDirectory.has(allocation.cohortId) || !allocation.cohort;
  });

  const equivalenceGroupByUnitId = new Map<string, string>(
    (equivalenceResult.data ?? []).map((row) => [row.unit_id, row.equivalence_group_id]),
  );
  const normalizeUnitTitle = (value?: string | null) =>
    (value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  const missingAllocations = activeTimetableAllocations.flatMap((allocation) => {
    // Resolved before the session count: a cohort's own teaching_allocation can be
    // fully covered by a session owned by a shared-class partner (e.g. Food Production
    // placed once for CND-JAN-MAR-2026 also covers DND-JAN-MAR-2026 as a participant).
    // Counting only teaching_allocation_id ownership left the partner cohort's card
    // stuck at "N of N sessions missing" forever, even though nothing further needed
    // to be scheduled for it.
    const participantIds = participantResolver.sanitize(
      allocation.cohortId,
      participantResolver.offeringIdForAllocation(allocation.id),
      Array.from(new Set([
        ...(allocation.participantCohortIds ?? []),
        allocation.cohortId,
      ])),
    );
    const allocationEquivGroup = equivalenceGroupByUnitId.get(allocation.unitId) ?? null;
    const allocationUnitTitle = normalizeUnitTitle(allocation.unit?.name);

    const activeSessionCount = activeSessionRows.filter((session) => {
      if (session.teaching_allocation_id === allocation.id) return true;

      // Participant-cohort overlap only covers this allocation when the scheduled
      // session is for the SAME unit (or an equivalent shared unit). Otherwise
      // every unrelated class taken by the cohort falsely counted toward this unit.
      const sessionUnitId = (session.unit_id as string | null) ?? null;
      const sessionUnit = first(session.units as Relation<{ name: string; code: string }>);
      const sessionEquivGroup = sessionUnitId
        ? equivalenceGroupByUnitId.get(sessionUnitId) ?? null
        : null;
      const sameUnit = Boolean(
        (sessionUnitId && sessionUnitId === allocation.unitId) ||
        (allocationEquivGroup && sessionEquivGroup && allocationEquivGroup === sessionEquivGroup) ||
        (allocationUnitTitle && allocationUnitTitle === normalizeUnitTitle(sessionUnit?.name)),
      );
      if (!sameUnit) return false;

      const sessionOwnerCohort = first(session.cohorts as Relation<{
        id: string;
        code: string;
        name: string;
        actual_size: number;
      }>);
      const sessionParticipantIds = new Set([
        ...((session.participant_cohort_ids as string[] | null) ?? []),
        ...(sessionOwnerCohort?.id ? [sessionOwnerCohort.id] : []),
      ]);
      return participantIds.some((id) => sessionParticipantIds.has(id));
    }).length;
    const expectedSessionCount = Number(allocation.weeklySessions);
    const missingSessionCount = Math.max(0, expectedSessionCount - activeSessionCount);
    const participantCohorts = participantIds
      .map((id) => {
        const c = cohortDirectory.get(id);
        return c ? { id: c.id, code: c.code } : null;
      })
      .filter((c): c is { id: string; code: string } => Boolean(c));
    const participantCodes = participantCohorts.map((c) => c.code);
    const isSharedClass = participantCodes.length > 1;

    return missingSessionCount > 0
      ? [{
          id: allocation.id,
          unitCode: allocation.unit?.code ?? 'Unit',
          unitName: allocation.unit?.name ?? 'Unknown unit',
          cohortCode: allocation.cohort?.code ?? 'Unknown cohort',
          trainerName: allocation.trainer?.fullName ?? 'Unassigned trainer',
          trainerStaffNumber: allocation.trainer?.staffNumber ?? null,
          cohortId: allocation.cohortId,
          unitId: allocation.unitId,
          trainerId: allocation.trainerId,
          missingSessionCount,
          expectedSessionCount,
          participantCohortIds: participantIds,
          participantCohortCodes: participantCodes,
          participantCohorts,
          isSharedClass,
          isFullDaySession: allocation.isFullDaySession,
        }]
      : [];
  });

  return {
    sessions,
    missingAllocations,
    workingDays: (dayResult.data ?? []).map((day) => ({
      id: day.id,
      label: day.day_of_week.charAt(0).toUpperCase() + day.day_of_week.slice(1),
      sequenceNumber: day.sequence_number,
    })),
    timeSlots: (slotResult.data ?? []).map((slot) => ({
      id: slot.id,
      label: `${slot.name} · ${slot.starts_at.slice(0, 5)}–${slot.ends_at.slice(0, 5)}`,
      startsAt: slot.starts_at,
      endsAt: slot.ends_at,
      sequenceNumber: slot.sequence_number,
    })),
    rooms: (roomResult.data ?? []).map((room) => ({
      id: room.id,
      name: room.name,
      label: room.code,
      capacity: room.capacity,
    })),
    trainers: (trainerResult.data ?? []).map((t) => ({
      id: t.id,
      fullName: t.full_name,
      staffNumber: t.staff_number,
      homeDepartment: t.home_department,
      departmentId: t.department_id,
      normalWeeklyHours: Number(t.normal_weekly_hours),
      workloadRole: t.workload_role,
      allocatedHours: workloads.get(t.id) ?? 0,
    })),
    profile,
  };
});