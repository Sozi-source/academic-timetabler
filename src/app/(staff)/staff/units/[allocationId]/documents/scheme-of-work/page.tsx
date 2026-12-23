import { notFound } from 'next/navigation';
import { requireTrainerAccess } from '@/features/auth/authorization';
import { getDocumentHeaderContext } from '@/features/teaching-documents/record-of-work-actions';
import { getAuthoritativeSyllabusForAllocation } from '@/features/teaching-documents/authoritative-syllabus/queries';
import { buildSchemeOfWorkFromSyllabus } from '@/features/teaching-documents/authoritative-syllabus/generators';
import { getAssessmentMilestones } from '@/features/teaching-documents/assessment-milestones';
import { TVETDocumentViewer } from '@/features/teaching-documents/tvet-document-viewer';
import { getTeachingDocumentAllocationStatus } from '@/features/teaching-documents/trainer-submission-actions';

interface PageProps { params: Promise<{ allocationId: string }>; }

export default async function TVETSchemeOfWorkPage({ params }: PageProps) {
  await requireTrainerAccess();
  const { allocationId } = await params;
  const header = await getDocumentHeaderContext(allocationId);
  if (!header) notFound();

  const [lookup, milestones, initialStatus] = await Promise.all([
    getAuthoritativeSyllabusForAllocation(allocationId),
    getAssessmentMilestones(header.academicPeriodId ?? undefined),
    getTeachingDocumentAllocationStatus(allocationId, 'scheme_of_work'),
  ]);

  if (!lookup.syllabus) {
    const isNonTeaching = lookup.status === 'non_teaching';
    return (
      <div
        className={
          isNonTeaching
            ? 'rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-700'
            : 'rounded-xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-900'
        }
      >
        <p className="font-semibold">
          {isNonTeaching
            ? 'Non-teaching unit — no Scheme of Work required'
            : 'Syllabus pending — Scheme of Work not yet available'}
        </p>
        <p className="mt-1">
          {lookup.reason ||
            `${header.unitCode} (${header.unitName}) is not yet linked to an approved KNEC syllabus unit.`}
        </p>
      </div>
    );
  }

  const schemeOfWork = buildSchemeOfWorkFromSyllabus(header, lookup.syllabus, milestones);
  // Regulator-approved syllabus documents are read-only for trainers (no editing).
  return (
    <TVETDocumentViewer
      type="scheme_of_work"
      allocationId={allocationId}
      schemeOfWork={schemeOfWork}
      initialStatus={initialStatus}
      canEditCurriculum={false}
    />
  );
}
