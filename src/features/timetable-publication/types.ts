export type TimetableVersionStatus =
  | 'draft'
  | 'under_review'
  | 'approved'
  | 'published'
  | 'archived';

export interface PublicationActionState {
  status: 'idle' | 'success' | 'error';
  title: string;
  message: string;
  actionHref?: string;
  actionLabel?: string;
}

export const initialPublicationActionState: PublicationActionState = {
  status: 'idle',
  title: '',
  message: '',
};

export interface PublishedSessionSnapshot {
  id: string;
  trainerId: string | null;
  cohortName: string;
  unitCode: string;
  unitName: string;
  trainerName: string;
  trainerStaffNumber?: string | null;
  roomCode: string | null;
  roomName: string;
  day: string;
  daySequence: number;
  startTime: string;
  endTime: string;
  sessionNumber: number;
  deliveryMode: string;
  isLocked: boolean;
  notes: string | null;
}

export interface TimetablePublicationEvent {
  id: string;
  eventType: string;
  fromStatus: string | null;
  toStatus: string;
  note: string | null;
  performedAt: string;
}

export interface TimetableVersion {
  id: string;
  academicPeriodId: string;
  versionNumber: number;
  status: TimetableVersionStatus;
  title: string;
  changeSummary: string | null;
  sessionCount: number;
  conflictCount: number;
  snapshot: PublishedSessionSnapshot[];
  createdAt: string;
  submittedAt: string | null;
  approvedAt: string | null;
  publishedAt: string | null;
  archivedAt: string | null;
  events: TimetablePublicationEvent[];
}
