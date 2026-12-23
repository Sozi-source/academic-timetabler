export type SyllabusSourceStatus =
  | 'complete'
  | 'incomplete_source'
  | 'ocr_verify_required'
  | 'pending_syllabus_source'
  | 'non_teaching';

export interface SyllabusContentItem {
  code: string;
  heading: string;
  details: string[];
}

export interface SyllabusSubModule {
  id: string;
  syllabusUnitId: string;
  sequence: number;
  code: string;
  title: string;
  theoryHours: number;
  practicalHours: number;
  totalHours: number;
  competence: string;
  theoryObjectives: string[];
  theoryContent: SyllabusContentItem[];
  practicalObjectives: string[];
  practicalContent: SyllabusContentItem[];
  summaryContentItems: string[];
}

export interface ResolvedUnitSyllabus {
  syllabusDocumentId: string;
  syllabusDocumentName: string;
  examiningBody: string;
  syllabusVersionNumber: number;
  syllabusUnitId: string;
  syllabusCode: string;
  moduleNumber: number;
  title: string;
  description: string;
  generalObjectives: string[];
  nominalHours: number;
  theoryHours: number;
  practicalHours: number;
  suggestedResources: string[];
  suggestedActivities: string[];
  suggestedEvaluationMethods: string[];
  sourcePageStart: number | null;
  sourcePageEnd: number | null;
  missingPages: number[];
  ocrPages: number[];
  sourceStatus: SyllabusSourceStatus;
  linkId: string;
  linkMode: 'equivalence_group' | 'direct_unit';
  equivalenceGroupName: string | null;
  subModuleCodesSlice: string[] | null;
  subModules: SyllabusSubModule[];
}

export interface SyllabusLookupResult {
  unitId: string;
  unitCode: string;
  unitName: string;
  syllabus: ResolvedUnitSyllabus | null;
  status: 'linked' | 'pending_syllabus_source' | 'non_teaching';
  reason: string | null;
}

export type DerivedSessionKind =
  | 'theory'
  | 'practical'
  | 'cat'
  | 'exam'
  | 'revision';

export interface DerivedSchemeSession {
  schemeRowKey: string;
  weekNumber: number;
  sessionNumber: number;
  sessionKind: DerivedSessionKind;
  subModuleId: string | null;
  subModuleCode: string;
  subModuleTitle: string;
  topic: string;
  subTopics: string[];
  specificLearningOutcomes: string[];
  competence: string;
  plannedHours: number;
  learningActivities: string[];
  resources: string[];
  evaluationMethods: string[];
  remarks: string;
}

export interface AuthoritativeUnitLinkRow {
  unitId: string;
  unitCode: string;
  unitName: string;
  programmeCode: string;
  equivalenceGroupId: string | null;
  equivalenceGroupName: string | null;
  linkId: string | null;
  linkMode: 'equivalence_group' | 'direct_unit' | null;
  syllabusUnitId: string | null;
  syllabusCode: string | null;
  syllabusTitle: string | null;
  sourceStatus: SyllabusSourceStatus;
  missingPages: number[];
  ocrPages: number[];
  subModuleCodesSlice: string[] | null;
}
