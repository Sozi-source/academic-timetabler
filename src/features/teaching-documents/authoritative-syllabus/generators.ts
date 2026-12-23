import {
  DEFAULT_ASSESSMENT_MILESTONES,
  type AssessmentMilestones,
} from '../assessment-milestones';
import type {
  TVETCourseOutlineData,
  TVETDocumentHeaderContext,
  TVETSchemeOfWorkData,
  TVETSchemeOfWorkWeek,
} from '../tvet-standards';
import type {
  DerivedSchemeSession,
  ResolvedUnitSyllabus,
  SyllabusContentItem,
  SyllabusSubModule,
} from './types';

function formatContentItems(items: SyllabusContentItem[]): string[] {
  const out: string[] = [];
  for (const item of items) {
    const label = item.heading?.trim();
    if (label) {
      if (item.details && item.details.length > 0) {
        out.push(`${label} (${item.details.join('; ')})`);
      } else {
        out.push(label);
      }
    } else if (item.details && item.details.length > 0) {
      out.push(...item.details);
    }
  }
  return out;
}

function buildSourceWarning(syllabus: ResolvedUnitSyllabus): string | undefined {
  const parts: string[] = [];
  if (syllabus.missingPages.length > 0) {
    parts.push(
      `Incomplete source scan: printed page(s) ${syllabus.missingPages.join(', ')} are missing from the uploaded curriculum copy.`,
    );
  }
  if (syllabus.ocrPages.length > 0) {
    parts.push(
      `Source page(s) ${syllabus.ocrPages.join(', ')} were extracted via local OCR and should be spot-checked against the physical curriculum.`,
    );
  }
  return parts.length > 0 ? parts.join(' ') : undefined;
}

function cleanTeachingWeeks(
  totalWeeks: number,
  milestones: AssessmentMilestones,
): { teachingWeeks: number[]; assessmentWeeks: Set<number> } {
  const assessmentWeeks = new Set<number>();
  if (milestones.catWeek && milestones.catWeek >= 1 && milestones.catWeek <= totalWeeks) {
    assessmentWeeks.add(milestones.catWeek);
  }
  if (milestones.examWeek && milestones.examWeek >= 1 && milestones.examWeek <= totalWeeks) {
    assessmentWeeks.add(milestones.examWeek);
  }
  const teachingWeeks: number[] = [];
  for (let w = 1; w <= totalWeeks; w++) {
    if (!assessmentWeeks.has(w)) teachingWeeks.push(w);
  }
  return { teachingWeeks, assessmentWeeks };
}

/**
 * Distribute ordered verbatim sub-modules evenly/proportionally across teaching weeks
 * weighted by each sub-module's real total hours (theory + practical).
 */
function assignSubModulesToTeachingWeeks(
  subModules: SyllabusSubModule[],
  teachingWeeks: number[],
): Map<number, SyllabusSubModule[]> {
  const result = new Map<number, SyllabusSubModule[]>();
  for (const w of teachingWeeks) result.set(w, []);
  if (subModules.length === 0 || teachingWeeks.length === 0) return result;

  const T = teachingWeeks.length;
  const N = subModules.length;

  if (N === T) {
    for (let i = 0; i < T; i++) {
      result.get(teachingWeeks[i])!.push(subModules[i]);
    }
    return result;
  }

  if (N < T) {
    // Allocate >= 1 week per sub-module; assign extra weeks to sub-modules with most hours
    const alloc = new Array<number>(N).fill(1);
    let remaining = T - N;
    const priority = subModules
      .map((sm, idx) => ({ idx, hours: sm.totalHours || sm.theoryHours + sm.practicalHours || 1 }))
      .sort((a, b) => b.hours - a.hours || a.idx - b.idx);
    let ptr = 0;
    while (remaining > 0) {
      alloc[priority[ptr % priority.length].idx] += 1;
      remaining -= 1;
      ptr += 1;
    }
    let weekPtr = 0;
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < alloc[i]; k++) {
        result.get(teachingWeeks[weekPtr++])!.push(subModules[i]);
      }
    }
    return result;
  }

  // N > T: pack contiguous sub-modules proportionally by cumulative hours
  const weights = subModules.map((sm) => Math.max(1, sm.totalHours || sm.theoryHours + sm.practicalHours || 1));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let cumWeight = 0;
  let wIdx = 0;
  for (let i = 0; i < N; i++) {
    const remainingSubs = N - i;
    const remainingWeeks = T - wIdx;
    if (remainingWeeks <= 1) {
      result.get(teachingWeeks[T - 1])!.push(subModules[i]);
      continue;
    }
    const targetEnd = ((wIdx + 1) / T) * totalWeight;
    result.get(teachingWeeks[wIdx])!.push(subModules[i]);
    cumWeight += weights[i];
    if (cumWeight >= targetEnd && remainingSubs - 1 >= remainingWeeks - 1) {
      wIdx += 1;
    }
  }
  return result;
}

function uniqueStrings(lists: string[][]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of lists) {
    for (const item of list) {
      const trimmed = item.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(trimmed);
      }
    }
  }
  return out;
}

function formatOutcomeBullets(leadIn: string, objectives: string[]): string {
  if (objectives.length === 0) return '';
  return [leadIn, ...objectives.map((o) => `• ${o.replace(/^[•\-*\s]+/, '').trim()}`)].join('\n');
}

/**
 * Derive Course Outline strictly from the verbatim regulator-approved syllabus unit.
 * Zero synthetic filler, zero regex-invented objectives, zero overwritten references.
 */
export function buildCourseOutlineFromSyllabus(
  context: TVETDocumentHeaderContext,
  syllabus: ResolvedUnitSyllabus,
  milestones?: AssessmentMilestones | null,
  totalWeeks = 14,
): TVETCourseOutlineData {
  const effectiveMilestones = milestones ?? DEFAULT_ASSESSMENT_MILESTONES;
  const { teachingWeeks, assessmentWeeks } = cleanTeachingWeeks(totalWeeks, effectiveMilestones);
  const weekAssignments = assignSubModulesToTeachingWeeks(syllabus.subModules, teachingWeeks);

  const weeklySchedule: TVETCourseOutlineData['weeklySchedule'] = [];
  const warning = buildSourceWarning(syllabus);

  for (let w = 1; w <= totalWeeks; w++) {
    if (assessmentWeeks.has(w)) {
      const isCat = w === effectiveMilestones.catWeek;
      weeklySchedule.push({
        weekNumber: w,
        topicTitle: isCat
          ? effectiveMilestones.catRemarks || 'Continuous Assessment Test (CAT)'
          : effectiveMilestones.examRemarks || 'End of Term Examination',
        subTopics: [],
        hours: context.weeklyHours,
      });
      continue;
    }

    const assigned = weekAssignments.get(w) ?? [];
    if (assigned.length === 0) continue;

    const topicTitle = assigned
      .map((sm) => `${sm.code} ${sm.title}`.trim())
      .join(' & ');

    // Prefer verbatim theory/practice content headings; fall back to printed summary table items
    const subTopics = uniqueStrings(
      assigned.map((sm) => {
        const tc = sm.theoryContent.map((c) => c.heading).filter(Boolean);
        const pc = sm.practicalContent.map((c) => c.heading).filter(Boolean);
        if (tc.length > 0 || pc.length > 0) return [...tc, ...pc];
        return sm.summaryContentItems;
      }),
    );

    const hours = assigned.reduce(
      (sum, sm) => sum + (sm.totalHours || sm.theoryHours + sm.practicalHours),
      0,
    );

    weeklySchedule.push({
      weekNumber: w,
      topicTitle,
      subTopics,
      hours: assigned.length > 1 || hours === 0 ? context.weeklyHours : hours,
    });
  }

  const effectiveHeader: TVETDocumentHeaderContext = {
    ...context,
    totalNominalHours: syllabus.nominalHours || context.totalNominalHours,
  };

  const assessmentSummary = [
    `Continuous Assessment Test (CAT) [Week ${effectiveMilestones.catWeek}${effectiveMilestones.catDate ? ` · ${effectiveMilestones.catDate}` : ''}] — 30%`,
    `Final Summative Examination [Week ${effectiveMilestones.examWeek}${effectiveMilestones.examDate ? ` · ${effectiveMilestones.examDate}` : ''}] — 70%`,
    ...(syllabus.suggestedEvaluationMethods.length > 0
      ? [`KNEC Suggested Evaluation Methods: ${syllabus.suggestedEvaluationMethods.join(', ')}`]
      : []),
  ].join('\n');

  const competences = syllabus.subModules
    .map((sm) => sm.competence.trim())
    .filter(Boolean);

  return {
    header: effectiveHeader,
    isAvailable: syllabus.subModules.length > 0 || Boolean(syllabus.description),
    notReadyMessage: warning,
    unitDescription: syllabus.description,
    overallCompetency: competences.length > 0
      ? competences[0]
      : syllabus.generalObjectives.join('; '),
    learningOutcomes: syllabus.generalObjectives,
    weeklySchedule,
    teachingLearningApproaches: syllabus.suggestedActivities.join('\n'),
    assessmentApproaches: assessmentSummary,
    assessmentMatrix: {
      continuousAssessment: { cat: 30, courseworkWeightedTotal: 30 },
      finalExamination: 70,
      finalTotal: 100,
    },
    references: syllabus.suggestedResources,
    instructionalEquipment: syllabus.suggestedResources,
  };
}

/**
 * Derive granular session-by-session Scheme of Work rows strictly from verbatim
 * syllabus sub-modules (C, T0/T1..Tn, P0/P1..Pn, real T/P hours, real resources & activities).
 *
 * This single array deterministically generates BOTH:
 *   1. The institutional Scheme of Work table (plannedWeeks)
 *   2. The Record of Work template (1:1 session keys bound to published timetable slots)
 */
export function buildSchemeSessionsFromSyllabus(
  syllabus: ResolvedUnitSyllabus,
  milestones?: AssessmentMilestones | null,
  totalWeeks = 14,
  sessionsPerWeek = 2,
): DerivedSchemeSession[] {
  const effectiveMilestones = milestones ?? DEFAULT_ASSESSMENT_MILESTONES;
  const { teachingWeeks, assessmentWeeks } = cleanTeachingWeeks(totalWeeks, effectiveMilestones);
  const weekAssignments = assignSubModulesToTeachingWeeks(syllabus.subModules, teachingWeeks);

  const sessions: DerivedSchemeSession[] = [];
  const defaultResources = syllabus.suggestedResources;
  const defaultActivities = syllabus.suggestedActivities;
  const defaultEval = syllabus.suggestedEvaluationMethods;

  for (let w = 1; w <= totalWeeks; w++) {
    if (assessmentWeeks.has(w)) {
      const isCat = w === effectiveMilestones.catWeek;
      const title = isCat
        ? effectiveMilestones.catRemarks || 'Continuous Assessment Test (CAT)'
        : effectiveMilestones.examRemarks || 'End of Term Examination';
      const dateRemark = isCat ? effectiveMilestones.catDate : effectiveMilestones.examDate;
      sessions.push({
        schemeRowKey: `w${w}-s1-${isCat ? 'cat' : 'exam'}`,
        weekNumber: w,
        sessionNumber: 1,
        sessionKind: isCat ? 'cat' : 'exam',
        subModuleId: null,
        subModuleCode: isCat ? 'CAT' : 'EXAM',
        subModuleTitle: title,
        topic: title,
        subTopics: [],
        specificLearningOutcomes: [],
        competence: '',
        plannedHours: 2,
        learningActivities: [],
        resources: [],
        evaluationMethods: isCat ? ['Continuous Assessment Test'] : ['Summative Examination'],
        remarks: dateRemark ? `${title} · Date: ${dateRemark}` : title,
      });
      continue;
    }

    const assigned = weekAssignments.get(w) ?? [];
    if (assigned.length === 0) continue;

    const primarySm = assigned[0];
    const combinedCode = assigned.map((sm) => sm.code).join(' & ');
    const combinedTitle = assigned.map((sm) => `${sm.code} ${sm.title}`).join(' & ');

    const theoryObjectives = uniqueStrings(assigned.map((sm) => sm.theoryObjectives));
    const theorySubtopics = uniqueStrings(
      assigned.map((sm) => {
        const items = formatContentItems(sm.theoryContent);
        return items.length > 0 ? items : sm.summaryContentItems;
      }),
    );
    const practicalObjectives = uniqueStrings(assigned.map((sm) => sm.practicalObjectives));
    const practicalSubtopics = uniqueStrings(
      assigned.map((sm) => formatContentItems(sm.practicalContent)),
    );
    const competence = assigned
      .map((sm) => sm.competence.trim())
      .filter(Boolean)
      .join(' ');
    const theoryHours = assigned.reduce((s, sm) => s + sm.theoryHours, 0);
    const practicalHours = assigned.reduce((s, sm) => s + sm.practicalHours, 0);

    // Session 1: Verbatim Theory content (T0 objectives + T1..Tn content)
    sessions.push({
      schemeRowKey: `w${w}-s1-${primarySm.code}-theory`,
      weekNumber: w,
      sessionNumber: 1,
      sessionKind: 'theory',
      subModuleId: primarySm.id,
      subModuleCode: combinedCode,
      subModuleTitle: combinedTitle,
      topic: combinedTitle,
      subTopics: theorySubtopics,
      specificLearningOutcomes: theoryObjectives,
      competence,
      plannedHours: theoryHours || 2,
      learningActivities: defaultActivities,
      resources: defaultResources,
      evaluationMethods: defaultEval,
      remarks: '',
    });

    // Session 2: Verbatim Practice content (P0 objective + P1..Pn content) when scheduled or present
    if (sessionsPerWeek >= 2 && (practicalObjectives.length > 0 || practicalSubtopics.length > 0 || practicalHours > 0)) {
      sessions.push({
        schemeRowKey: `w${w}-s2-${primarySm.code}-practical`,
        weekNumber: w,
        sessionNumber: 2,
        sessionKind: 'practical',
        subModuleId: primarySm.id,
        subModuleCode: combinedCode,
        subModuleTitle: combinedTitle,
        topic: `${combinedTitle} — Practice`,
        subTopics: practicalSubtopics.length > 0 ? practicalSubtopics : theorySubtopics,
        specificLearningOutcomes: practicalObjectives.length > 0 ? practicalObjectives : theoryObjectives,
        competence,
        plannedHours: practicalHours || 2,
        learningActivities: defaultActivities,
        resources: defaultResources,
        evaluationMethods: defaultEval,
        remarks: '',
      });
    }
  }

  return sessions;
}

/**
 * Derive institutional 14-week Scheme of Work view directly from verbatim syllabus.
 */
export function buildSchemeOfWorkFromSyllabus(
  context: TVETDocumentHeaderContext,
  syllabus: ResolvedUnitSyllabus,
  milestones?: AssessmentMilestones | null,
  totalWeeks = 14,
): TVETSchemeOfWorkData & { sessions: DerivedSchemeSession[] } {
  const effectiveMilestones = milestones ?? DEFAULT_ASSESSMENT_MILESTONES;
  const sessions = buildSchemeSessionsFromSyllabus(syllabus, effectiveMilestones, totalWeeks, 2);
  const { teachingWeeks, assessmentWeeks } = cleanTeachingWeeks(totalWeeks, effectiveMilestones);
  const weekAssignments = assignSubModulesToTeachingWeeks(syllabus.subModules, teachingWeeks);

  const plannedWeeks: TVETSchemeOfWorkWeek[] = [];

  for (let w = 1; w <= totalWeeks; w++) {
    if (assessmentWeeks.has(w)) {
      const isCat = w === effectiveMilestones.catWeek;
      const title = isCat
        ? effectiveMilestones.catRemarks || 'Continuous Assessment Test (CAT)'
        : effectiveMilestones.examRemarks || 'End of Term Examination';
      const dateRemark = isCat ? effectiveMilestones.catDate : effectiveMilestones.examDate;
      plannedWeeks.push({
        weekNumber: w,
        topic: title,
        subTopics: '',
        specificLearningOutcomes: '',
        learningActivities: '',
        resourcesAndReferences: '',
        assessmentAndRemarks: dateRemark ? `${title}\nDate: ${dateRemark}` : title,
      });
      continue;
    }

    const assigned = weekAssignments.get(w) ?? [];
    if (assigned.length === 0) continue;

    const topic = assigned.map((sm) => `${sm.code} ${sm.title}`).join(' & ');
    const theorySub = uniqueStrings(
      assigned.map((sm) => {
        const items = formatContentItems(sm.theoryContent);
        return items.length > 0 ? items : sm.summaryContentItems;
      }),
    );
    const pracSub = uniqueStrings(assigned.map((sm) => formatContentItems(sm.practicalContent)));
    const allSubLines = [
      ...(theorySub.length > 0 ? ['Theory:', ...theorySub.map((x) => `• ${x}`)] : []),
      ...(pracSub.length > 0 ? ['Practice:', ...pracSub.map((x) => `• ${x}`)] : []),
    ];

    const theoryObj = uniqueStrings(assigned.map((sm) => sm.theoryObjectives));
    const pracObj = uniqueStrings(assigned.map((sm) => sm.practicalObjectives));
    const sloBlocks = [
      ...(theoryObj.length > 0
        ? [formatOutcomeBullets('Theory — By the end of the sub-module unit, the trainee should be able to:', theoryObj)]
        : []),
      ...(pracObj.length > 0
        ? [formatOutcomeBullets('Practice — By the end of the sub-module unit, the trainee should be able to:', pracObj)]
        : []),
    ];

    const tHrs = assigned.reduce((s, sm) => s + sm.theoryHours, 0);
    const pHrs = assigned.reduce((s, sm) => s + sm.practicalHours, 0);
    const hoursTag = tHrs + pHrs > 0 ? `T: ${tHrs}h · P: ${pHrs}h · Total: ${tHrs + pHrs}h` : '';
    const evalLine = syllabus.suggestedEvaluationMethods.length > 0
      ? syllabus.suggestedEvaluationMethods.join(' · ')
      : '';
    const remarks = [hoursTag, evalLine].filter(Boolean).join('\n');

    plannedWeeks.push({
      weekNumber: w,
      topic,
      subTopics: allSubLines.join('\n'),
      specificLearningOutcomes: sloBlocks.join('\n\n'),
      learningActivities: syllabus.suggestedActivities.join('\n'),
      resourcesAndReferences: syllabus.suggestedResources.join('\n'),
      assessmentAndRemarks: remarks,
    });
  }

  return {
    header: {
      ...context,
      totalNominalHours: syllabus.nominalHours || context.totalNominalHours,
    },
    isAvailable: syllabus.subModules.length > 0,
    notReadyMessage: buildSourceWarning(syllabus),
    plannedWeeks,
    sessions,
  };
}
