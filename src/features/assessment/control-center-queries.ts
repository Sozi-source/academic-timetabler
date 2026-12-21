import 'server-only';

import { cache } from 'react';
import { requireHodAccess } from '@/features/auth/authorization';
import { createAdminClient } from '@/lib/supabase/admin';
import { resolveAssessmentEntryWindow } from './marks-entry-window';

type Relation<T> = T | T[] | null;
function one<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export interface AssessmentControlCenterItem {
  id: string;
  unitId: string;
  equivalenceGroupId: string | null;
  equivalentUnitIds: string[];
  equivalentUnitCodes: string[];
  canonicalUnitName: string | null;
  unitCode: string;
  unitName: string;
  academicPeriodId: string;
  academicPeriodName: string;
  cohortId: string | null;
  cohortName: string;
  trainerNames: string[];
  populationCount: number;
  populationLocked: boolean;
  populationLockedAt: string | null;
  marksSource: 'excel' | 'online' | 'mixed' | 'pending';
  totalExpected: number;
  satCount: number;
  absentCount: number;
  missingCount: number;
  workflowStatus: string;
  isSubmitted: boolean;
  submittedAt: string | null;
  catMarksFinalizedAt: string | null;
  isFinalised: boolean;
  finalisedAt: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  trainerEntryOpen: boolean;
  trainerCatEntryOpen: boolean;
  trainerExamEntryOpen: boolean;
}

export interface MarksEntryComponentStatus {
  isOpen: boolean;
  openCount: number;
  totalCount: number;
}

export interface MarksEntryStatus {
  isOpen: boolean;
  openCount: number;
  totalCount: number;
  cat?: MarksEntryComponentStatus;
  exam?: MarksEntryComponentStatus;
}

export interface AssessmentControlCenterSummary {
  totalMarkbooks: number;
  totalPopulation: number;
  rosterLockedCount: number;
  rosterUnlockedCount: number;
  submittedCount: number;
  finalisedCount: number;
  publishedCount: number;
  excelSourceCount: number;
  onlineSourceCount: number;
  totalMissingMarks: number;
  entryOpenCount: number;
  entryLockedCount: number;
}

export interface AssessmentSubmissionTrackerRow {
  id: string;
  assessmentId: string;
  unit: string;
  unitCode: string;
  cohort: string;
  component: string;
  status: 'Submitted' | 'In progress' | 'Not started';
  submittedAt: string | null;
  submittedBy: string | null;
}

export interface AssessmentControlCenterData {
  periods: Array<{ id: string; code: string; name: string; status: string }>;
  selectedPeriodId: string;
  selectedPeriodName: string;
  departmentName: string;
  summary: AssessmentControlCenterSummary;
  items: AssessmentControlCenterItem[];
  submissions: AssessmentSubmissionTrackerRow[];
  unitRegistrationCounts: Record<string, number>;
  marksEntryStatus: MarksEntryStatus;
}

export const getAssessmentControlCenterData = cache(
  async (targetPeriodId?: string): Promise<AssessmentControlCenterData> => {
    const profile = await requireHodAccess();
    if (!profile.activeDepartmentId) {
      return {
        periods: [],
        selectedPeriodId: '',
        selectedPeriodName: '',
        departmentName: '',
        summary: {
          totalMarkbooks: 0,
          totalPopulation: 0,
          rosterLockedCount: 0,
          rosterUnlockedCount: 0,
          submittedCount: 0,
          finalisedCount: 0,
          publishedCount: 0,
          excelSourceCount: 0,
          onlineSourceCount: 0,
          totalMissingMarks: 0,
          entryOpenCount: 0,
          entryLockedCount: 0,
        },
        items: [],
        submissions: [],
        unitRegistrationCounts: {},
        marksEntryStatus: {
          isOpen: false,
          openCount: 0,
          totalCount: 0,
        },
      };
    }

    const admin = createAdminClient();

    // 1. Load academic periods
    const { data: periodRows, error: periodError } = await admin
      .from('academic_periods')
      .select('id, code, name, status, starts_on')
      .order('starts_on', { ascending: false });

    if (periodError) {
      throw new Error(`Unable to load academic periods: ${periodError.message}`);
    }

    const periods = (periodRows ?? []).map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      status: row.status,
    }));

    const activePeriod =
      (targetPeriodId ? periods.find((p) => p.id === targetPeriodId) : null) ??
      periods.find((p) => p.status === 'active') ??
      periods[0] ??
      null;

    if (!activePeriod) {
      return {
        periods,
        selectedPeriodId: '',
        selectedPeriodName: 'No period selected',
        departmentName: profile.departmentName ?? 'Department',
        summary: {
          totalMarkbooks: 0,
          totalPopulation: 0,
          rosterLockedCount: 0,
          rosterUnlockedCount: 0,
          submittedCount: 0,
          finalisedCount: 0,
          publishedCount: 0,
          excelSourceCount: 0,
          onlineSourceCount: 0,
          totalMissingMarks: 0,
          entryOpenCount: 0,
          entryLockedCount: 0,
        },
        items: [],
        submissions: [],
        unitRegistrationCounts: {},
        marksEntryStatus: {
          isOpen: false,
          openCount: 0,
          totalCount: 0,
        },
      };
    }

    // 2. Fetch assessment events for the department and academic period
    const baseEventSelect = `
      id,
      title,
      unit_id,
      academic_period_id,
      cohort_id,
      status,
      operational_assessment_type,
      operational_workflow_status,
      population_locked_at,
      marks_submitted_at,
      finalised_at,
      published_at,
      attendance_finalized_at,
      cat_marks_finalized_at,
      exam_marks_finalized_at,
      trainer_entry_open,
      unit:units(id, code, name),
      cohort:cohorts(id, name),
      academic_period:academic_periods(id, code, name)
    `;

    const phasedEventSelect = `
      id,
      title,
      unit_id,
      academic_period_id,
      cohort_id,
      status,
      operational_assessment_type,
      operational_workflow_status,
      population_locked_at,
      marks_submitted_at,
      finalised_at,
      published_at,
      attendance_finalized_at,
      cat_marks_finalized_at,
      exam_marks_finalized_at,
      trainer_entry_open,
      trainer_cat_entry_open,
      trainer_exam_entry_open,
      unit:units(id, code, name),
      cohort:cohorts(id, name),
      academic_period:academic_periods(id, code, name)
    `;

    let { data: events, error: eventsError } = await admin
      .from('assessment_events')
      .select(phasedEventSelect)
      .eq('department_id', profile.activeDepartmentId)
      .eq('academic_period_id', activePeriod.id)
      .eq('title', 'Unit Markbook')
      .order('created_at', { ascending: false });

    if (eventsError && eventsError.code === '42703') {
      const fallbackResult = await admin
        .from('assessment_events')
        .select(baseEventSelect)
        .eq('department_id', profile.activeDepartmentId)
        .eq('academic_period_id', activePeriod.id)
        .eq('title', 'Unit Markbook')
        .order('created_at', { ascending: false });
      events = fallbackResult.data as typeof events;
      eventsError = fallbackResult.error;
    }

    if (eventsError) {
      throw new Error(`Unable to load assessment events: ${eventsError.message}`);
    }

    const eventRows = events ?? [];
    if (eventRows.length === 0) {
      return {
        periods,
        selectedPeriodId: activePeriod.id,
        selectedPeriodName: activePeriod.name,
        departmentName: profile.departmentName ?? 'Department',
        summary: {
          totalMarkbooks: 0,
          totalPopulation: 0,
          rosterLockedCount: 0,
          rosterUnlockedCount: 0,
          submittedCount: 0,
          finalisedCount: 0,
          publishedCount: 0,
          excelSourceCount: 0,
          onlineSourceCount: 0,
          totalMissingMarks: 0,
          entryOpenCount: 0,
          entryLockedCount: 0,
        },
        items: [],
        submissions: [],
        unitRegistrationCounts: {},
        marksEntryStatus: {
          isOpen: false,
          openCount: 0,
          totalCount: 0,
        },
      };
    }

    const eventIds = eventRows.map((e) => e.id);
    const unitIds = [...new Set(eventRows.map((e) => e.unit_id).filter(Boolean))];

    // Only HOD-approved equivalence groups combine programme-specific unit records.
    const { data: equivalenceRows, error: equivalenceError } = await admin
      .from('unit_equivalence_members')
      .select('unit_id,equivalence_group_id,group:unit_equivalence_groups!inner(id,canonical_name,status)')
      .in('unit_id', unitIds)
      .eq('status', 'approved')
      .eq('group.status', 'active');
    if (equivalenceError) throw new Error(`Unable to load approved unit equivalences: ${equivalenceError.message}`);
    const equivalenceByUnit = new Map<string, { id: string; canonicalName: string }>();
    for (const row of equivalenceRows ?? []) {
      const group = one(row.group as Relation<{ id: string; canonical_name: string; status: string }>);
      if (group) equivalenceByUnit.set(row.unit_id, { id: group.id, canonicalName: group.canonical_name });
    }
    const groupIds = [...new Set([...equivalenceByUnit.values()].map((group) => group.id))];
    const { data: groupMembers, error: groupMembersError } = groupIds.length
      ? await admin.from('unit_equivalence_members')
        .select('equivalence_group_id,unit_id')
        .in('equivalence_group_id', groupIds)
        .eq('status', 'approved')
      : { data: [], error: null };
    if (groupMembersError) throw new Error(`Unable to load equivalent unit members: ${groupMembersError.message}`);
    const membersByGroup = new Map<string, string[]>();
    for (const member of groupMembers ?? []) {
      membersByGroup.set(member.equivalence_group_id, [...(membersByGroup.get(member.equivalence_group_id) ?? []), member.unit_id]);
    }
    const candidateEquivalentUnitIds = [...new Set([...unitIds, ...[...membersByGroup.values()].flat()])];
    const { data: equivalentUnits, error: equivalentUnitsError } = await admin
      .from('units')
      .select('id,code,programme:programmes!inner(department_id)')
      .in('id', candidateEquivalentUnitIds)
      .eq('programme.department_id', profile.activeDepartmentId);
    if (equivalentUnitsError) throw new Error(`Unable to load equivalent unit codes: ${equivalentUnitsError.message}`);
    const allowedUnitIds = new Set((equivalentUnits ?? []).map((unit) => unit.id));
    const equivalentUnitIdsByUnit = new Map<string, string[]>();
    for (const [groupId, memberIds] of membersByGroup) {
      if (![...equivalenceByUnit.values()].some((group) => group.id === groupId)) continue;
      const departmentMemberIds = memberIds.filter((memberUnitId) => allowedUnitIds.has(memberUnitId));
      for (const memberUnitId of departmentMemberIds) equivalentUnitIdsByUnit.set(memberUnitId, departmentMemberIds);
    }
    const allUnitIds = [...allowedUnitIds];
    const unitCodeById = new Map((equivalentUnits ?? []).map((unit) => [unit.id, unit.code]));

    // Use current reporting-confirmed registrations as the candidate source. Assessment populations
    // are snapshots and can drift after a student's unit registration is corrected.
    const fetchCurrentRegistrations = async () => {
      const pageSize = 1000;
      const rows: Array<{ unit_id: string; student_id: string; cohort_id: string }> = [];
      let offset = 0;

      while (true) {
        const { data, error } = await admin
          .from('assessment_registration_candidates')
          .select('unit_id,student_id,cohort_id')
          .eq('academic_period_id', activePeriod.id)
          .eq('registration_status', 'registered')
          .in('unit_id', allUnitIds)
          .order('unit_id', { ascending: true })
          .order('student_id', { ascending: true })
          .range(offset, offset + pageSize - 1);

        if (error) throw new Error(`Unable to load reporting-confirmed unit registrations: ${error.message}`);
        if (!data?.length) break;
        rows.push(...data);
        if (data.length < pageSize) break;
        offset += pageSize;
      }

      return rows;
    };

    const [
      { data: populations, error: popError },
      registrations,
      { data: results, error: resError },
      { data: onlineDrafts, error: draftsError },
      { data: allocations, error: allocError },
    ] = await Promise.all([
      admin
        .from('assessment_population')
        .select('assessment_event_id, student_id, attendance_status')
        .in('assessment_event_id', eventIds),
      fetchCurrentRegistrations(),
      admin
        .from('assessment_results')
        .select('assessment_event_id, student_id, import_source, operational_result_status, component_marks, total_mark')
        .in('assessment_event_id', eventIds),
      admin
        .from('assessment_online_mark_drafts')
        .select('assessment_id, student_id, assignment_mark, presentation_mark, rat_mark, cat_mark, exam_mark')
        .in('assessment_id', eventIds),
      admin
        .from('teaching_allocations')
        .select('unit_id, cohort_id, participant_cohort_ids, trainer:trainers(id, full_name)')
        .eq('academic_period_id', activePeriod.id)
        .in('unit_id', allUnitIds)
        .in('status', ['draft', 'active']),
    ]);

    if (popError) throw new Error(`Unable to load assessment populations: ${popError.message}`);
    if (resError) throw new Error(`Unable to load assessment results: ${resError.message}`);
    if (draftsError) throw new Error(`Unable to load online marks drafts: ${draftsError.message}`);
    if (allocError) throw new Error(`Unable to load teaching allocations: ${allocError.message}`);

    // Map teaching allocations -> trainers per unit
    const unitTrainersMap = new Map<string, Set<string>>();
    for (const alloc of allocations ?? []) {
      const trainer = one(alloc.trainer as Relation<{ id: string; full_name: string }>);
      if (trainer?.full_name && alloc.unit_id) {
        if (!unitTrainersMap.has(alloc.unit_id)) {
          unitTrainersMap.set(alloc.unit_id, new Set());
        }
        unitTrainersMap.get(alloc.unit_id)!.add(trainer.full_name.trim());
      }
    }

    // Map populations per event
    const eventPopulationsMap = new Map<string, typeof populations>();
    for (const pop of populations ?? []) {
      if (!eventPopulationsMap.has(pop.assessment_event_id)) {
        eventPopulationsMap.set(pop.assessment_event_id, []);
      }
      eventPopulationsMap.get(pop.assessment_event_id)!.push(pop);
    }

    const registrationsByUnitCohortMap = new Map<string, typeof registrations>();
    for (const registration of registrations ?? []) {
      const key = `${registration.unit_id}:${registration.cohort_id}`;
      if (!registrationsByUnitCohortMap.has(key)) {
        registrationsByUnitCohortMap.set(key, []);
      }
      registrationsByUnitCohortMap.get(key)!.push(registration);
    }

    const registrationKeysByUnitGroup = new Map<string, Set<string>>();
    for (const registration of registrations ?? []) {
      const equivalenceGroupId = equivalenceByUnit.get(registration.unit_id)?.id;
      const groupKey = equivalenceGroupId ? `equivalence:${equivalenceGroupId}` : `unit:${registration.unit_id}`;
      if (!registrationKeysByUnitGroup.has(groupKey)) registrationKeysByUnitGroup.set(groupKey, new Set());
      registrationKeysByUnitGroup.get(groupKey)!.add(`${registration.cohort_id}:${registration.student_id}`);
    }
    const unitRegistrationCounts: Record<string, number> = {};
    for (const unitId of allUnitIds) {
      const equivalenceGroupId = equivalenceByUnit.get(unitId)?.id;
      const groupKey = equivalenceGroupId ? `equivalence:${equivalenceGroupId}` : `unit:${unitId}`;
      unitRegistrationCounts[unitId] = registrationKeysByUnitGroup.get(groupKey)?.size ?? 0;
    }

    // Map results per event
    const eventResultsMap = new Map<string, typeof results>();
    for (const res of results ?? []) {
      if (!eventResultsMap.has(res.assessment_event_id)) {
        eventResultsMap.set(res.assessment_event_id, []);
      }
      eventResultsMap.get(res.assessment_event_id)!.push(res);
    }

    // Map online drafts per event
    const eventDraftsMap = new Map<string, typeof onlineDrafts>();
    for (const draft of onlineDrafts ?? []) {
      if (!eventDraftsMap.has(draft.assessment_id)) {
        eventDraftsMap.set(draft.assessment_id, []);
      }
      eventDraftsMap.get(draft.assessment_id)!.push(draft);
    }

    const { data: submissionRecords, error: submissionsError } = await admin
      .from('assessment_mark_component_submissions')
      .select('assessment_id,cohort_id,component_key,submitted_at,submitted_by')
      .in('assessment_id', eventIds);
    if (submissionsError) throw new Error(`Unable to load component submissions: ${submissionsError.message}`);
    const submitterIds = [...new Set((submissionRecords ?? []).map((row) => row.submitted_by).filter((id): id is string => Boolean(id)))];
    const { data: submitterProfiles, error: submittersError } = submitterIds.length
      ? await admin.from('profiles').select('id,full_name').in('id', submitterIds)
      : { data: [], error: null };
    if (submittersError) throw new Error(`Unable to load submission names: ${submittersError.message}`);
    const submitterNameById = new Map((submitterProfiles ?? []).map((row) => [row.id, row.full_name]));
    const cohortIds = [...new Set((registrations ?? []).map((row) => row.cohort_id).filter(Boolean))];
    const { data: cohortRows, error: cohortsError } = cohortIds.length
      ? await admin.from('cohorts').select('id,name,code').in('id', cohortIds)
      : { data: [], error: null };
    if (cohortsError) throw new Error(`Unable to load cohort names: ${cohortsError.message}`);
    const cohortNameById = new Map((cohortRows ?? []).map((row) => [row.id, row.name || row.code || 'Cohort']));
    const submissionByScope = new Map((submissionRecords ?? []).map((row) => [
      `${row.assessment_id}:${row.cohort_id ?? 'all'}:${row.component_key}`,
      row,
    ]));
    const componentKeys = ['assignment', 'presentation', 'rat', 'cat', 'exam'] as const;
    const submissions: AssessmentSubmissionTrackerRow[] = [];
    for (const event of eventRows) {
      const unit = one(event.unit as Relation<{ id: string; code: string; name: string }>);
      const cohort = one(event.cohort as Relation<{ id: string; name: string }>);
      const eventCohortIds = event.cohort_id
        ? [event.cohort_id]
        : [...new Set((registrations ?? []).filter((row) => row.unit_id === event.unit_id).map((row) => row.cohort_id))];
      const scopes: Array<string | null> = eventCohortIds.length ? eventCohortIds : [null];
      const drafts = eventDraftsMap.get(event.id) ?? [];
      const resultsForEvent = eventResultsMap.get(event.id) ?? [];
      const equivalentUnitIds = equivalentUnitIdsByUnit.get(event.unit_id) ?? [event.unit_id];
      const siblingEvents = eventRows.filter((e) => e.id !== event.id && equivalentUnitIds.includes(e.unit_id));

      for (const scopeId of scopes) {
        for (const component of componentKeys) {
          const directRecord = submissionByScope.get(`${event.id}:${scopeId ?? 'all'}:${component}`)
            ?? submissionByScope.get(`${event.id}:all:${component}`);
          const siblingRecord = directRecord ? null : siblingEvents
            .map((s) => submissionByScope.get(`${s.id}:${scopeId ?? 'all'}:${component}`) ?? submissionByScope.get(`${s.id}:all:${component}`))
            .find(Boolean);
          const record = directRecord ?? siblingRecord;

          const hasDraft = drafts.some((draft) =>
            component === 'assignment' ? draft.assignment_mark !== null
              : component === 'presentation' ? draft.presentation_mark !== null
                : component === 'rat' ? draft.rat_mark !== null
                  : component === 'cat' ? draft.cat_mark !== null : draft.exam_mark !== null,
          );
          const hasImportedMarks = resultsForEvent.some((result) => {
            const marks = result.component_marks;
            if (!marks || typeof marks !== 'object' || Array.isArray(marks)) return false;
            const markKey = component === 'cat' ? 'cat1' : component;
            const value = (marks as Record<string, unknown>)[markKey];
            return value !== null && value !== undefined;
          });
          const isCatFinalized = component === 'cat' && Boolean(
            event.cat_marks_finalized_at || siblingEvents.some((s) => Boolean(s.cat_marks_finalized_at)),
          );
          submissions.push({
            id: `${event.id}:${scopeId ?? 'all'}:${component}`,
            assessmentId: event.id,
            unit: unit?.name ?? 'Unit markbook',
            unitCode: unit?.code ?? '',
            cohort: scopeId ? (cohort?.id === scopeId ? cohort.name : cohortNameById.get(scopeId) ?? 'Cohort') : 'All cohorts',
            component: component === 'rat' ? 'RAT' : component.toUpperCase(),
            status: (record || isCatFinalized) ? 'Submitted' : hasDraft || hasImportedMarks ? 'In progress' : 'Not started',
            submittedAt: record?.submitted_at ?? (isCatFinalized ? (event.cat_marks_finalized_at ?? siblingEvents.find((s) => s.cat_marks_finalized_at)?.cat_marks_finalized_at ?? null) : null),
            submittedBy: record?.submitted_by ? submitterNameById.get(record.submitted_by) ?? 'Trainer' : null,
          });
        }
      }
    }

    // Build items
    const items: AssessmentControlCenterItem[] = [];

    for (const event of eventRows) {
      const unit = one(event.unit as Relation<{ id: string; code: string; name: string }>);
      const cohort = one(event.cohort as Relation<{ id: string; name: string }>);
      const period = one(event.academic_period as Relation<{ id: string; code: string; name: string }>);
      const evPops = eventPopulationsMap.get(event.id) ?? [];
      const currentRegistrations = event.cohort_id
        ? registrationsByUnitCohortMap.get(`${event.unit_id}:${event.cohort_id}`) ?? []
        : registrations?.filter((registration) => registration.unit_id === event.unit_id) ?? [];
      const evResults = eventResultsMap.get(event.id) ?? [];
      const evDrafts = eventDraftsMap.get(event.id) ?? [];

      const totalExpected = currentRegistrations.length;
      const trainerNames = Array.from(unitTrainersMap.get(event.unit_id) ?? []);

      // Determine marks source
      const sources = new Set(evResults.map((r) => r.import_source).filter(Boolean));
      let marksSource: 'excel' | 'online' | 'mixed' | 'pending' = 'pending';
      if (sources.has('excel') && sources.has('online')) {
        marksSource = 'mixed';
      } else if (sources.has('excel')) {
        marksSource = 'excel';
      } else if (sources.has('online')) {
        marksSource = 'online';
      } else if (evDrafts.length > 0) {
        marksSource = 'online';
      }

      // Count sat, absent, and missing marks
      const resultMapByStudent = new Map(evResults.map((r) => [r.student_id, r]));
      const draftMapByStudent = new Map(evDrafts.map((draft) => [draft.student_id, draft]));
      let satCount = 0;
      let absentCount = 0;
      let missingCount = 0;

      const attendanceByStudent = new Map(evPops.map((population) => [population.student_id, population.attendance_status]));
      for (const registration of currentRegistrations) {
        const res = resultMapByStudent.get(registration.student_id);
        const draft = draftMapByStudent.get(registration.student_id);
        if (attendanceByStudent.get(registration.student_id) === 'absent' || res?.operational_result_status === 'absent') {
          absentCount += 1;
        } else if (
          res &&
          (res.operational_result_status === 'sat' ||
            (res.total_mark !== null && res.total_mark !== undefined))
        ) {
          satCount += 1;
        } else if (
          draft && [draft.assignment_mark, draft.presentation_mark, draft.rat_mark, draft.cat_mark, draft.exam_mark].some((mark) => mark !== null)
        ) {
          satCount += 1;
        } else {
          missingCount += 1;
        }
      }

      const equivalentUnitIds = equivalentUnitIdsByUnit.get(event.unit_id) ?? [event.unit_id];
      const siblingEvents = eventRows.filter((e) => e.id !== event.id && equivalentUnitIds.includes(e.unit_id));

      const isLocked = Boolean(
        event.population_locked_at ||
          event.cat_marks_finalized_at ||
          event.exam_marks_finalized_at ||
          event.marks_submitted_at ||
          event.finalised_at ||
          event.status === 'submitted' ||
          event.status === 'closed' ||
          siblingEvents.some((s) => s.cat_marks_finalized_at || s.exam_marks_finalized_at || s.marks_submitted_at || s.finalised_at),
      );

      const isSubmitted = Boolean(
        event.marks_submitted_at ||
          event.operational_workflow_status === 'submitted' ||
          event.status === 'submitted' ||
          siblingEvents.some((s) => s.marks_submitted_at || s.operational_workflow_status === 'submitted' || s.status === 'submitted'),
      );

      const isFinalised = Boolean(
        event.finalised_at ||
          event.exam_marks_finalized_at ||
          event.operational_workflow_status === 'finalised' ||
          siblingEvents.some((s) => s.finalised_at || s.exam_marks_finalized_at || s.operational_workflow_status === 'finalised'),
      );

      const isPublished = Boolean(
        event.published_at || (isFinalised && event.published_at !== null) || siblingEvents.some((s) => s.published_at),
      );

      const catMarksFinalizedAt = event.cat_marks_finalized_at ?? siblingEvents.find((s) => s.cat_marks_finalized_at)?.cat_marks_finalized_at ?? null;

      const entryWindow = resolveAssessmentEntryWindow(event);
      items.push({
        id: event.id,
        unitId: event.unit_id,
        equivalenceGroupId: equivalenceByUnit.get(event.unit_id)?.id ?? null,
        equivalentUnitIds: equivalentUnitIdsByUnit.get(event.unit_id) ?? [event.unit_id],
        equivalentUnitCodes: (equivalentUnitIdsByUnit.get(event.unit_id) ?? [event.unit_id])
          .map((memberUnitId) => unitCodeById.get(memberUnitId))
          .filter((code): code is string => Boolean(code)),
        canonicalUnitName: equivalenceByUnit.get(event.unit_id)?.canonicalName ?? null,
        unitCode: unit?.code ?? 'Unit',
        unitName: unit?.name ?? 'Unit markbook',
        academicPeriodId: activePeriod.id,
        academicPeriodName: period?.name ?? activePeriod.name,
        cohortId: event.cohort_id,
        cohortName: cohort?.name ?? 'All cohorts',
        trainerNames,
        populationCount: totalExpected,
        populationLocked: isLocked,
        populationLockedAt: event.population_locked_at,
        marksSource,
        totalExpected,
        satCount,
        absentCount,
        missingCount,
        workflowStatus: isFinalised ? 'finalised' : isSubmitted ? 'submitted' : event.status ?? 'draft',
        isSubmitted,
        submittedAt: event.marks_submitted_at,
        catMarksFinalizedAt,
        isFinalised,
        finalisedAt: event.finalised_at ?? event.exam_marks_finalized_at,
        isPublished,
        publishedAt: event.published_at,
        trainerEntryOpen: entryWindow.trainerEntryOpen,
        trainerCatEntryOpen: entryWindow.trainerCatEntryOpen,
        trainerExamEntryOpen: entryWindow.trainerExamEntryOpen,
      });
    }

    // Build overall summaries
    const summary: AssessmentControlCenterSummary = {
      totalMarkbooks: items.length,
      totalPopulation: items.reduce((acc, item) => acc + item.totalExpected, 0),
      rosterLockedCount: items.filter((item) => item.populationLocked).length,
      rosterUnlockedCount: items.filter((item) => !item.populationLocked).length,
      submittedCount: items.filter((item) => item.isSubmitted).length,
      finalisedCount: items.filter((item) => item.isFinalised).length,
      publishedCount: items.filter((item) => item.isPublished).length,
      excelSourceCount: items.filter((item) => item.marksSource === 'excel').length,
      onlineSourceCount: items.filter((item) => item.marksSource === 'online').length,
      totalMissingMarks: items.reduce((acc, item) => acc + item.missingCount, 0),
      entryOpenCount: items.filter((item) => item.trainerEntryOpen).length,
      entryLockedCount: items.filter((item) => !item.trainerEntryOpen).length,
    };

    const openCount = items.filter((item) => item.trainerEntryOpen).length;
    const catOpenCount = items.filter((item) => item.trainerCatEntryOpen).length;
    const examOpenCount = items.filter((item) => item.trainerExamEntryOpen).length;

    return {
      periods,
      selectedPeriodId: activePeriod.id,
      selectedPeriodName: activePeriod.name,
      departmentName: profile.departmentName ?? 'Department',
      summary,
      items,
      submissions,
      unitRegistrationCounts,
      marksEntryStatus: {
        isOpen: openCount > 0,
        openCount,
        totalCount: items.length,
        cat: {
          isOpen: catOpenCount > 0,
          openCount: catOpenCount,
          totalCount: items.length,
        },
        exam: {
          isOpen: examOpenCount > 0,
          openCount: examOpenCount,
          totalCount: items.length,
        },
      },
    };
  }
);
