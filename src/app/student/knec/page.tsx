import { Award } from 'lucide-react';

import { StudentPortalFeatureHidden } from '@/components/student/student-portal-feature-hidden';
import { StudentPortalShell } from '@/components/student/student-portal-shell';
import { EmptyState } from '@/components/ui/empty-state';
import { StudentKnecBookingClient } from '@/features/knec/student-knec-booking-client';
import { getKnecBookingFormContext, getStudentKnecPortalData } from '@/features/knec/queries';
import { isStudentPortalFeatureEnabled } from '@/features/student-portal/controls';
import { requireCompletedStudentPortalAccess } from '@/features/student-portal/guard';

export const dynamic = 'force-dynamic';

export default async function StudentKnecPage({
  searchParams,
}: {
  searchParams: Promise<{ bookingId?: string }>;
}) {
  const { session, student: identity } = await requireCompletedStudentPortalAccess();

  const params = await searchParams;
  const [knecData, formContext] = await Promise.all([
    getStudentKnecPortalData(session.studentId),
    getKnecBookingFormContext({ studentId: session.studentId, bookingId: params.bookingId }),
  ]);

  if (!isStudentPortalFeatureEnabled(identity.portalControls, 'knec_exams')) {
    return (
      <StudentPortalShell student={identity}>
        <StudentPortalFeatureHidden sectionName="KNEC Exams & Booking" />
      </StudentPortalShell>
    );
  }

  return (
    <StudentPortalShell student={identity}>
      {!knecData ? (
        <EmptyState
          icon={Award}
          title="KNEC profile unavailable"
          description="Your student KNEC profile could not be initialized. Contact your HOD."
        />
      ) : (
        <StudentKnecBookingClient
          summary={knecData.summary}
          openSeries={knecData.openSeries}
          latestFormContext={formContext}
          submissions={knecData.submissions}
        />
      )}
    </StudentPortalShell>
  );
}
