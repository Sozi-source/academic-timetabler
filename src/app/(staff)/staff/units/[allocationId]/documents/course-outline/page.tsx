import { notFound } from 'next/navigation';
import { requireTrainerAccess } from '@/features/auth/authorization';
import { getDocumentHeaderContext } from '@/features/teaching-documents/record-of-work-actions';
import { getAuthoritativeSyllabusForAllocation } from '@/features/teaching-documents/authoritative-syllabus/queries';
import { buildCourseOutlineFromSyllabus } from '@/features/teaching-documents/authoritative-syllabus/generators';
import { getAssessmentMilestones } from '@/features/teaching-documents/assessment-milestones';
import { TVETDocumentViewer } from '@/features/teaching-documents/tvet-document-viewer';
import { getTeachingDocumentAllocationStatus } from '@/features/teaching-documents/trainer-submission-actions';

interface PageProps { params: Promise<{ allocationId: string }>; }

export default async function TVETCourseOutlinePage({ params }: PageProps) {
  await requireTrainerAccess();
  const { allocationId } = await params;
  const header = await getDocumentHeaderContext(allocationId);
  if (!header) notFound();

  const [lookup, milestones, initialStatus] = await Promise.all([
    getAuthoritativeSyllabusForAllocation(allocationId),
    getAssessmentMilestones(header.academicPeriodId ?? undefined),
    getTeachingDocumentAllocationStatus(allocationId, 'course_outline'),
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
            ? 'Non-teaching unit — no Course Outline required'
            : 'Syllabus pending — Course Outline not yet available'}
        </p>
        <p className="mt-1">
          {lookup.reason ||
            `${header.unitCode} (${header.unitName}) is not yet linked to an approved KNEC syllabus unit.`}
        </p>
      </div>
    );
  }

  const courseOutline = buildCourseOutlineFromSyllabus(header, lookup.syllabus, milestones);
  // Regulator-approved syllabus documents are read-only for trainers (no editing).
  return (
    <TVETDocumentViewer
      type="course_outline"
      allocationId={allocationId}
      courseOutline={courseOutline}
      initialStatus={initialStatus}
      canEditCurriculum={false}
    />
  );
}
