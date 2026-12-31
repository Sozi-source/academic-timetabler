import type { StudentPortalControlsMap } from './controls';

export type StudentRegistrationSubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'verified'
  | 'returned';

export type StudentPortalRegistrationState =
  | 'not_registered'
  | 'pre_registered'
  | 'confirmed'
  | 'deregistered';

export interface StudentPortalIdentity {
  id: string;
  admissionNumber: string;
  fullName: string;
  programmeName: string;
  programmeCode: string;
  departmentId?: string;
  departmentName: string;
  cohortId: string | null;
  cohortName: string | null;
  academicPeriodNumber: number | null;
  stageCode: string | null;
  stageName: string | null;
  lifecycleStatus: string;
  detailsVerifiedAt: string | null;
  profileComplete?: boolean;
  missingBiodataFields?: string[];
  portalControls?: StudentPortalControlsMap;
}

export interface StudentPortalPeriod {
  id: string;
  code: string;
  name: string;
  startsOn: string;
  endsOn: string;
}

export interface StudentPortalUnit {
  registrationId: string;
  unitId: string;
  unitCode: string;
  unitName: string;
  registrationStatus: string;
  source: string;
  registeredAt: string;
}

export interface StudentPortalRegistrationContext {
  student: StudentPortalIdentity;
  period: StudentPortalPeriod | null;
  submission: {
    id: string;
    status: StudentRegistrationSubmissionStatus;
    verificationNote: string | null;
    submittedAt: string | null;
    verifiedAt: string | null;
  } | null;
  registrationState: StudentPortalRegistrationState;
  reportingStatus: 'pending' | 'reported' | 'deferred' | 'dropped_out' | null;
  reportedOn: string | null;
  units: StudentPortalUnit[];
}

export interface StudentPortalTimetableSession {
  id: string;
  dayName: string;
  daySequence: number;
  startSequence: number;
  startsAt: string;
  endsAt: string;
  unitId: string;
  unitCode?: string | null;
  unitName: string;
  trainerName: string;
  trainerStaffNumber?: string | null;
  roomLabel: string;
  deliveryMode: string;
}

export interface StudentPortalDocument {
  id: string;
  documentType: string;
  unitName: string;
  versionNumber: number;
  approvedAt: string | null;
}

export interface StudentPortalProfileDetails {
  admissionNumber: string;
  fullName: string;
  kcseIndexNumber: string | null;
  nationalIdNumber: string | null;
  phoneNumber: string | null;
  birthCertificateEntryNumber: string | null;
  email: string | null;
  detailsVerifiedAt: string | null;
}
