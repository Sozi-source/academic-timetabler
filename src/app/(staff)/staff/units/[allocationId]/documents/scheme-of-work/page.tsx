import { notFound } from 'next/navigation';
import { requireTrainerAccess } from '@/features/auth/authorization';
import { getDocumentHeaderContext } from '@/features/teaching-documents/record-of-work-actions';
import { getApprovedCurriculumForUnitCode } from '@/features/teaching-documents/curriculum-content/queries';
import { getAssessmentMilestones } from '@/features/teaching-documents/assessment-milestones';
import { generateTVETSchemeOfWork } from '@/features/teaching-documents/tvet-standards';
import { TVETDocumentViewer } from '@/features/teaching-documents/tvet-document-viewer';
import { getTeachingDocumentAllocationStatus } from '@/features/teaching-documents/trainer-submission-actions';

interface PageProps { params: Promise<{ allocationId: string }>; }

export default async function TVETSchemeOfWorkPage({ params }: PageProps) {
  const profile = await requireTrainerAccess();
  const canEditCurriculum = profile.role === 'hod' || profile.role === 'system_admin';
  const { allocationId } = await params;
  const header = await getDocumentHeaderContext(allocationId);
  if (!header) notFound();

  const [curriculum, milestones, initialStatus] = await Promise.all([
    getApprovedCurriculumForUnitCode(header.unitCode, header.unitName, 'scheme_of_work'),
    getAssessmentMilestones(header.academicPeriodId ?? undefined),
    getTeachingDocumentAllocationStatus(allocationId, 'scheme_of_work'),
  ]);

  if (!curriculum) {
    return <div className="rounded-xl border border-border bg-surface p-6 text-sm text-text-muted">Curriculum content is not configured for this unit.</div>;
  }
  const schemeOfWork = generateTVETSchemeOfWork(header, curriculum, milestones);
  return (
    <TVETDocumentViewer
      type="scheme_of_work"
      allocationId={allocationId}
      schemeOfWork={schemeOfWork}
      initialStatus={initialStatus}
      canEditCurriculum={canEditCurriculum}
    />
  );
}

