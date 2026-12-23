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

function sliceEvenly<T>(items: T[], parts: number, partIndex: number): T[] {
  if (parts <= 1 || items.length === 0) return items;
  if (items.length <= parts) {
    // Give 1 item per part while available; avoid crashing on extra parts
    return partIndex < items.length ? [items[partIndex]] : [];
  }
  const base = Math.floor(items.length / parts);
  const rem = items.length % parts;
  const start = partIndex * base + Math.min(partIndex, rem);
  const size = base + (partIndex < rem ? 1 : 0);
  return items.slice(start, start + size);
}

function splitHoursEvenly(total: number, parts: number, partIndex: number): number {
  if (parts <= 1 || total <= 0) return total;
  const base = Math.floor(total / parts);
  const rem = total % parts;
  return base + (partIndex < rem ? 1 : 0);
}

function sliceSubModuleForPart(
  sm: SyllabusSubModule,
  partIndex: number,
  totalParts: number,
): SyllabusSubModule {
  if (totalParts <= 1) return sm;

  const theoryHours = splitHoursEvenly(sm.theoryHours, totalParts, partIndex);
  const practicalHours = splitHoursEvenly(sm.practicalHours, totalParts, partIndex);
  const rawTotal = sm.theoryHours > 0 ? sm.theoryHours : sm.totalHours;
  const totalHours = splitHoursEvenly(rawTotal, totalParts, partIndex);

  const theoryContent = sm.theoryContent.length >= totalParts
    ? sliceEvenly(sm.theoryContent, totalParts, partIndex)
    : partIndex === 0
      ? sm.theoryContent
      : [];
  const practicalContent = sm.practicalContent.length >= totalParts
    ? sliceEvenly(sm.practicalContent, totalParts, partIndex)
    : partIndex === totalParts - 1
      ? sm.practicalContent
      : [];
  const summaryContentItems = sliceEvenly(sm.summaryContentItems, totalParts, partIndex);

  // Split objectives across parts when possible; keep shared single objective if fewer than parts
  const theoryObjectives = sm.theoryObjectives.length >= totalParts
    ? sliceEvenly(sm.theoryObjectives, totalParts, partIndex)
    : sm.theoryObjectives;
  const practicalObjectives = sm.practicalObjectives.length >= totalParts
    ? sliceEvenly(sm.practicalObjectives, totalParts, partIndex)
    : sm.practicalObjectives;

  return {
    ...sm,
    theoryHours,
    practicalHours,
    totalHours,
    theoryContent,
    practicalContent,
    summaryContentItems,
    theoryObjectives,
    practicalObjectives,
  };
}

/**
 * Distribute ordered verbatim sub-modules evenly/proportionally across teaching weeks
 * weighted by each sub-module's theory hours (falling back to total hours only when
 * no sub-module carries theory hours).
 *
 * When a sub-module spans multiple weeks (N < T), its content, objectives, and
 * hours are partitioned into contiguous, non-overlapping weekly slices so topics
 * and hours NEVER duplicate across consecutive weeks.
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

  const useTheoryOnly = subModules.some((sm) => sm.theoryHours > 0);

  if (N < T) {
    // Allocate >= 1 week per sub-module; assign extra weeks proportionally by theory hours
    const alloc = new Array<number>(N).fill(1);
    const weights = subModules.map((sm) =>
      useTheoryOnly ? sm.theoryHours : sm.totalHours || 1,
    );
    let remaining = T - N;
    while (remaining > 0) {
      let bestIdx = 0;
      for (let i = 1; i < N; i++) {
        const bestRatio = weights[bestIdx] / alloc[bestIdx];
        const currRatio = weights[i] / alloc[i];
        if (currRatio > bestRatio || (currRatio === bestRatio && weights[i] > weights[bestIdx])) {
          bestIdx = i;
        }
      }
      alloc[bestIdx] += 1;
      remaining -= 1;
    }
    let weekPtr = 0;
    for (let i = 0; i < N; i++) {
      const parts = alloc[i];
      for (let k = 0; k < parts; k++) {
        result.get(teachingWeeks[weekPtr++])!.push(
          sliceSubModuleForPart(subModules[i], k, parts),
        );
      }
    }
    return result;
  }

  // N > T: pack contiguous sub-modules proportionally by cumulative theory hours
  const weights = subModules.map((sm) =>
    Math.max(1, useTheoryOnly ? sm.theoryHours : sm.totalHours || 1),
  );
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
  const subModulesWithSummary = new Set(
    syllabus.subModules
      .filter((sm) =>
        sm.summaryContentItems.some((item) => item.replace(/^[•·▪●◦\-*]+\s*/, '').trim().length > 0),
      )
      .map((sm) => sm.code),
  );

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

    // Prefer the concise verbatim KNEC summary table (`summaryContentItems`) for
    // Course Outlines; only fall back to detailed `formatContentItems` when the
    // original sub-module has no summary table rows (never leak detail rows onto
    // overflow slices of a sub-module that does have a summary table).
    const subTopics = uniqueStrings(
      assigned.map((sm) => {
        if (subModulesWithSummary.has(sm.code)) {
          return sm.summaryContentItems
            .map((item) => item.replace(/^[•·▪●◦\-*]+\s*/, '').trim())
            .filter(Boolean);
        }
        const tc = formatContentItems(sm.theoryContent);
        const pc = formatContentItems(sm.practicalContent);
        return [...tc, ...pc];
      }),
    );

    const hours = assigned.reduce(
      (sum, sm) => sum + sm.theoryHours,
      0,
    );

    weeklySchedule.push({
      weekNumber: w,
      topicTitle,
      subTopics,
      hours: syllabus.theoryHours === 0 ? context.weeklyHours : hours,
    });
  }

  const effectiveHeader: TVETDocumentHeaderContext = {
    ...context,
    totalNominalHours: syllabus.theoryHours || syllabus.nominalHours || context.totalNominalHours,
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

    const combinedObjectives = uniqueStrings([
      ...assigned.map((sm) => sm.theoryObjectives),
      ...assigned.map((sm) => sm.practicalObjectives),
    ]);
    const specificLearningOutcomes = combinedObjectives.length > 0
      ? formatOutcomeBullets(
          'By the end of the sub-module unit, the trainee should be able to:',
          combinedObjectives,
        )
      : '';

    const tHrs = assigned.reduce((s, sm) => s + sm.theoryHours, 0);
    const hoursTag = tHrs > 0 ? `Theory: ${tHrs}h` : '';
    const evalLine = syllabus.suggestedEvaluationMethods.length > 0
      ? syllabus.suggestedEvaluationMethods.join(' · ')
      : '';
    const remarks = [hoursTag, evalLine].filter(Boolean).join('\n');

    plannedWeeks.push({
      weekNumber: w,
      topic,
      subTopics: allSubLines.join('\n'),
      specificLearningOutcomes,
      learningActivities: syllabus.suggestedActivities.join('\n'),
      resourcesAndReferences: syllabus.suggestedResources.join('\n'),
      assessmentAndRemarks: remarks,
    });
  }

  return {
    header: {
      ...context,
      totalNominalHours: syllabus.theoryHours || syllabus.nominalHours || context.totalNominalHours,
    },
    isAvailable: syllabus.subModules.length > 0,
    notReadyMessage: buildSourceWarning(syllabus),
    plannedWeeks,
    sessions,
  };
}
