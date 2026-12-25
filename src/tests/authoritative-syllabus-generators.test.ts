import { describe, expect, it } from 'vitest';
import {
  buildCourseOutlineFromSyllabus,
  buildSchemeOfWorkFromSyllabus,
  buildSchemeSessionsFromSyllabus,
} from '@/features/teaching-documents/authoritative-syllabus/generators';
import type { ResolvedUnitSyllabus } from '@/features/teaching-documents/authoritative-syllabus/types';
import type { TVETDocumentHeaderContext } from '@/features/teaching-documents/tvet-standards';

const sampleHeader: TVETDocumentHeaderContext = {
  institutionName: 'Imperial College of Medical & Health Sciences',
  departmentName: 'Human Nutrition and Dietetics',
  academicPeriodName: 'SEP-DEC 2026',
  academicPeriodId: 'period-1',
  unitCode: 'DHN 2203',
  unitName: 'Biochemistry I',
  cohortName: 'DHN Sept 2026',
  trainerName: 'Jane Doe',
  totalNominalHours: 66,
  weeklyHours: 4,
};

const sampleSyllabus: ResolvedUnitSyllabus = {
  syllabusDocumentId: 'doc-1',
  syllabusDocumentName: 'Diploma in Nutrition and Dietetics (KNEC)',
  examiningBody: 'KNEC',
  syllabusVersionNumber: 1,
  syllabusUnitId: 'syl-26-2-0',
  syllabusCode: '26.2.0',
  moduleNumber: 2,
  title: 'Basic Biochemistry',
  description: 'Verbatim unit description from KNEC syllabus.',
  generalObjectives: ['Apply principles of biochemistry in human nutrition'],
  nominalHours: 66,
  theoryHours: 30,
  practicalHours: 36,
  suggestedResources: ['Lehninger Principles of Biochemistry', 'Laboratory glassware'],
  suggestedActivities: ['Lecture', 'Practical work'],
  suggestedEvaluationMethods: ['Written tests', 'Oral tests'],
  sourcePageStart: 283,
  sourcePageEnd: 296,
  missingPages: [],
  ocrPages: [],
  sourceStatus: 'complete',
  linkId: 'link-1',
  linkMode: 'equivalence_group',
  equivalenceGroupName: 'Biochemistry I',
  subModuleCodesSlice: null,
  subModules: [
    {
      id: 'sm-1',
      syllabusUnitId: 'syl-26-2-0',
      sequence: 1,
      code: '26.2.01',
      title: 'Introduction to Biochemistry',
      theoryHours: 2,
      practicalHours: 2,
      totalHours: 4,
      competence: 'Use simple biochemistry laboratory equipment',
      theoryObjectives: ['explain the meaning of terms', 'discuss the scope of biochemistry'],
      theoryContent: [
        { code: '26.2.01T1', heading: 'Meaning of terms', details: [] },
        { code: '26.2.01T2', heading: 'Scope of biochemistry', details: [] },
      ],
      practicalObjectives: ['identify common equipment in biochemistry laboratory'],
      practicalContent: [
        { code: '26.2.01P1', heading: 'Identifying common equipment in biochemistry laboratory', details: [] },
      ],
      summaryContentItems: ['Meaning of terms', 'Scope of biochemistry'],
    },
    {
      id: 'sm-2',
      syllabusUnitId: 'syl-26-2-0',
      sequence: 2,
      code: '26.2.02',
      title: 'Carbohydrates',
      theoryHours: 6,
      practicalHours: 8,
      totalHours: 14,
      competence: 'Identify carbohydrates in food samples',
      theoryObjectives: ['classify carbohydrates'],
      theoryContent: [
        { code: '26.2.02T1', heading: 'Classification of carbohydrates', details: ['i) monosaccharides', 'ii) disaccharides'] },
      ],
      practicalObjectives: ['carry out qualitative tests for carbohydrates'],
      practicalContent: [
        { code: '26.2.02P1', heading: 'Qualitative tests for carbohydrates', details: [] },
      ],
      summaryContentItems: ['Classification of carbohydrates'],
    },
  ],
};

describe('authoritative syllabus generators (zero synthesis)', () => {
  it('builds Course Outline verbatim preserving real textbooks and T/P hours', () => {
    const outline = buildCourseOutlineFromSyllabus(sampleHeader, sampleSyllabus, {
      catWeek: 8,
      examWeek: 14,
      catRemarks: 'CAT',
      examRemarks: 'End of Term Examination',
    });

    expect(outline.unitDescription).toBe('Verbatim unit description from KNEC syllabus.');
    expect(outline.references).toContain('Lehninger Principles of Biochemistry');
    expect(outline.learningOutcomes).toEqual(['Apply principles of biochemistry in human nutrition']);
    expect(outline.weeklySchedule.length).toBe(14);

    const catRow = outline.weeklySchedule.find((w) => w.weekNumber === 8);
    expect(catRow?.subTopics).toEqual([]);
  });

  it('builds Scheme of Work using verbatim T0/P0 objectives and real resources', () => {
    const scheme = buildSchemeOfWorkFromSyllabus(sampleHeader, sampleSyllabus, {
      catWeek: 8,
      examWeek: 14,
      catRemarks: 'CAT',
      examRemarks: 'End of Term Examination',
    });

    const w1 = scheme.plannedWeeks.find((w) => w.weekNumber === 1);
    expect(w1?.specificLearningOutcomes).toContain('explain the meaning of terms');
    expect(w1?.specificLearningOutcomes).toContain('identify common equipment in biochemistry laboratory');
    expect(w1?.specificLearningOutcomes).not.toContain('Theory —');
    expect(w1?.specificLearningOutcomes).not.toContain('Practice —');
    expect(w1?.subTopics).not.toContain('Theory:');
    expect(w1?.subTopics).not.toContain('Practice:');
    expect(w1?.resourcesAndReferences).toContain('Lehninger Principles of Biochemistry');
    expect(w1?.learningActivities).toContain('Practical work');
    expect(w1?.assessmentAndRemarks).toContain('Theory: 1h');
  });

  it('emits deterministic 1:1 Record of Work session keys for theory, practical, CAT, and exam', () => {
    const sessions = buildSchemeSessionsFromSyllabus(sampleSyllabus, {
      catWeek: 8,
      examWeek: 14,
      catRemarks: 'CAT',
      examRemarks: 'End of Term Examination',
    });

    expect(sessions.some((s) => s.schemeRowKey === 'w1-s1-26.2.01-theory' && s.sessionKind === 'theory')).toBe(true);
    expect(sessions.some((s) => s.schemeRowKey === 'w1-s2-26.2.01-practical' && s.sessionKind === 'practical')).toBe(true);
    expect(sessions.some((s) => s.schemeRowKey === 'w8-s1-cat' && s.sessionKind === 'cat')).toBe(true);
    expect(sessions.some((s) => s.schemeRowKey === 'w14-s1-exam' && s.sessionKind === 'exam')).toBe(true);
  });

  it('surfaces missingPages warnings honestly when source scan is incomplete', () => {
    const incomplete: ResolvedUnitSyllabus = {
      ...sampleSyllabus,
      missingPages: [21],
      sourceStatus: 'incomplete_source',
    };
    const outline = buildCourseOutlineFromSyllabus(sampleHeader, incomplete);
    expect(outline.notReadyMessage).toContain('21');
  });

  it('partitions multi-week sub-modules without repeating bullets or duplicating hours', () => {
    const outline = buildCourseOutlineFromSyllabus(sampleHeader, sampleSyllabus, {
      catWeek: 8,
      examWeek: 14,
      catRemarks: 'CAT',
      examRemarks: 'End of Term Examination',
    });

    // sampleSyllabus has 2 sub-modules across 12 teaching weeks -> sm-2 (6h theory) spans multiple weeks
    const sm2Rows = outline.weeklySchedule.filter((w) => w.topicTitle.includes('Carbohydrates'));
    expect(sm2Rows.length).toBeGreaterThan(1);

    const sm1Rows = outline.weeklySchedule.filter((w) => w.topicTitle.includes('Introduction to Biochemistry'));
    const totalSm1Hours = sm1Rows.reduce((sum, r) => sum + r.hours, 0);
    expect(totalSm1Hours).toBe(2);

    const totalSm2Hours = sm2Rows.reduce((sum, r) => sum + r.hours, 0);
    expect(totalSm2Hours).toBe(6);

    // Proportional allocation gives 6h sub-module more weeks than 2h sub-module
    expect(sm2Rows.length).toBeGreaterThan(sm1Rows.length);

    // No bullet heading should repeat verbatim across consecutive sliced rows
    const allSubTopics = sm2Rows.flatMap((r) => r.subTopics);
    expect(allSubTopics.filter((t) => t === 'Classification of carbohydrates').length).toBe(1);
    // Course Outline uses concise summary_content_items when available (not detailed practicalContent)
    expect(allSubTopics).not.toContain('Qualitative tests for carbohydrates');
  });

  it('strips leading bullets from Course Outline summary table items', () => {
    const withBullets: ResolvedUnitSyllabus = {
      ...sampleSyllabus,
      subModules: [
        {
          ...sampleSyllabus.subModules[0],
          summaryContentItems: ['• Definition and composition', '• Types of nucleic acids'],
        },
      ],
    };
    const outline = buildCourseOutlineFromSyllabus(sampleHeader, withBullets, undefined, 1);
    const allSubTopics = outline.weeklySchedule.flatMap((r) => r.subTopics);
    expect(allSubTopics).toEqual(['Definition and composition', 'Types of nucleic acids']);
  });

  it('preserves detail sub-items on Course Outline headings that depend on them when summary is empty', () => {
    const withDetails: ResolvedUnitSyllabus = {
      ...sampleSyllabus,
      subModules: [
        {
          ...sampleSyllabus.subModules[0],
          summaryContentItems: [],
          practicalContent: [
            { code: '26.2.04P3', heading: 'Identification of', details: ['i) DNA', 'ii) RNA'] },
          ],
        },
      ],
    };
    const outline = buildCourseOutlineFromSyllabus(sampleHeader, withDetails, undefined, 1);
    const allSubTopics = outline.weeklySchedule.flatMap((r) => r.subTopics);
    expect(allSubTopics).toContain('Identification of (i) DNA; ii) RNA)');
  });

  it('supports integrated Level 5/6 units with neutral evaluation label and totalHours allocation when theoryHours is 0', () => {
    const integratedSyllabus: ResolvedUnitSyllabus = {
      ...sampleSyllabus,
      syllabusDocumentId: 'doc-integrated',
      syllabusDocumentName: 'Principles of Human Nutrition — Integrated Curriculum (Level 5/6, 2025)',
      examiningBody: 'TVET CDACC',
      syllabusUnitId: 'syl-integrated-phn',
      syllabusCode: '0915 551 02 A',
      moduleNumber: 1,
      title: 'Principles of Human Nutrition',
      nominalHours: 80,
      theoryHours: 0,
      practicalHours: 0,
      suggestedEvaluationMethods: ['Written tests', 'Oral tests', 'Practical assessment', 'Assignments'],
      subModules: [
        {
          id: 'topic-1',
          syllabusUnitId: 'syl-integrated-phn',
          sequence: 1,
          code: '1.0',
          title: 'Introduction to Nutrition and Dietetics',
          theoryHours: 0,
          practicalHours: 0,
          totalHours: 10,
          competence: 'Define foundational nutrition terms and outline roles of the nutrition care team.',
          theoryObjectives: ['Define basic nutritional terms', 'Describe the history and importance of nutrition', 'Outline roles of the nutrition care team'],
          theoryContent: [
            { code: '1.1', heading: 'Basic nutritional concepts', details: ['Nutrition', 'Nutrients'] },
            { code: '1.2', heading: 'Orientation to the field of nutrition and dietetics', details: ['History'] },
            { code: '1.3', heading: 'Roles of the nutrition care team', details: ['Nutritionist', 'Dietician'] },
          ],
          practicalObjectives: [],
          practicalContent: [],
          summaryContentItems: [
            'Basic nutritional concepts',
            'Orientation to the field of nutrition and dietetics',
            'Roles of the nutrition care team',
          ],
        },
        {
          id: 'topic-2',
          syllabusUnitId: 'syl-integrated-phn',
          sequence: 2,
          code: '2.0',
          title: 'Macronutrients',
          theoryHours: 0,
          practicalHours: 0,
          totalHours: 20,
          competence: 'Classify macronutrients and explain their functions and deficiencies.',
          theoryObjectives: ['Classify macronutrients', 'Identify sources', 'Explain functions', 'Describe digestion'],
          theoryContent: [],
          practicalObjectives: ['Classify food samples by macronutrient group'],
          practicalContent: [],
          summaryContentItems: ['Classes of macronutrients', 'Organic food sources', 'Functions', 'Digestion'],
        },
      ],
    };

    const outline = buildCourseOutlineFromSyllabus(sampleHeader, integratedSyllabus, {
      catWeek: 8,
      examWeek: 14,
      catRemarks: 'CAT',
      examRemarks: 'End of Term Examination',
    });

    expect(outline.header.totalNominalHours).toBe(80);
    expect(outline.assessmentApproaches).toContain('Suggested Evaluation Methods: Written tests');
    expect(outline.assessmentApproaches).not.toContain('TVET CDACC');
    expect(outline.assessmentApproaches).not.toContain('KNEC Suggested');
    expect(outline.weeklySchedule.length).toBe(14);
    expect(outline.weeklySchedule[0].hours).toBe(sampleHeader.weeklyHours);

    const topic1Weeks = outline.weeklySchedule.filter((w) => w.topicTitle.includes('1.0'));
    const topic2Weeks = outline.weeklySchedule.filter((w) => w.topicTitle.includes('2.0'));
    expect(topic2Weeks.length).toBeGreaterThan(topic1Weeks.length);
  });
});
