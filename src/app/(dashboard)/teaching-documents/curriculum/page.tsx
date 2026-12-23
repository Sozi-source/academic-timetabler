import {
  BookOpenCheck,
  FileUp,
  UploadCloud,
} from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { getAssessmentMilestones } from '@/features/teaching-documents/assessment-milestones';
import { AssessmentMilestonesCard } from '@/features/teaching-documents/assessment-milestones-card';
import { listDepartmentUnitSyllabusLinks } from '@/features/teaching-documents/authoritative-syllabus/queries';
import { SyllabusRegistryClient } from '@/features/teaching-documents/authoritative-syllabus/syllabus-registry-client';
import { ClearDocumentsButton } from '@/features/teaching-documents/clear-documents-button';
import { getSemesterProgramOfActivitiesInfo } from '@/features/teaching-documents/program-of-activities/queries';

export default async function CurriculumContentPage() {
  const profile = await requireHodAccess();

  const [workingContext, linkData] = await Promise.all([
    getWorkingAcademicPeriodContext(),
    profile.activeDepartmentId
      ? listDepartmentUnitSyllabusLinks(profile.activeDepartmentId)
      : Promise.resolve({ rows: [], syllabusUnits: [] }),
  ]);

  const workingPeriod = workingContext.workingPeriod;
  const workingPeriodId = workingPeriod?.id ?? null;

  const [milestones, programInfo] = await Promise.all([
    getAssessmentMilestones(workingPeriodId),
    getSemesterProgramOfActivitiesInfo(workingPeriodId),
  ]);

  const { rows, syllabusUnits } = linkData;
  const nonTeachingCount = rows.filter((r) => r.sourceStatus === 'non_teaching').length;
  const teachableCount = rows.length - nonTeachingCount;
  const linkedCount = rows.filter((r) => Boolean(r.syllabusUnitId)).length;
  const pendingCount = rows.filter((r) => r.sourceStatus === 'pending_syllabus_source').length;
  const incompleteCount = rows.filter((r) => r.sourceStatus === 'incomplete_source').length;
  const ocrCount = rows.filter((r) => r.sourceStatus === 'ocr_verify_required').length;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Teaching documents"
        title="Authoritative Syllabus Registry"
        icon={BookOpenCheck}
        context={
          workingPeriod ? (
            <Badge variant={workingPeriod.status === 'active' ? 'info' : 'warning'}>
              Milestones semester: {workingPeriod.code} · {workingPeriod.name}
            </Badge>
          ) : null
        }
        backHref="/teaching-documents"
        backLabel="Back"
        actions={
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex">
              <ClearDocumentsButton />
            </span>

            <Link
              href="/teaching-documents/curriculum/bulk-upload"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3.5 text-xs font-semibold text-text-primary shadow-2xs hover:bg-surface-subtle transition"
            >
              <UploadCloud className="size-3.5 text-primary" />
              Bulk Upload
            </Link>

            <Link
              href="/teaching-documents/curriculum/individual-upload"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-white shadow-2xs hover:bg-primary-hover transition"
            >
              <FileUp className="size-3.5" />
              Upload Syllabus
            </Link>
          </div>
        }
      />

      <AssessmentMilestonesCard
        milestones={milestones}
        academicPeriodId={workingPeriodId}
        academicPeriodCode={workingPeriod?.code ?? null}
        academicPeriodName={workingPeriod?.name ?? null}
        isPeriodCustomized={programInfo.source === 'period'}
        isReadOnly={workingContext.isReadOnlyPeriod}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">
            Syllabus units
          </p>
          <p className="mt-1 text-xl font-bold text-text-primary">{syllabusUnits.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">
            Linked units
          </p>
          <p className="mt-1 text-xl font-bold text-emerald-700">
            {linkedCount}{' '}
            <span className="text-xs font-medium text-text-muted">/ {teachableCount}</span>
          </p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">
            Pending source
          </p>
          <p className="mt-1 text-xl font-bold text-amber-700">{pendingCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-white p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">
            Source flags
          </p>
          <p className="mt-1 text-xl font-bold text-slate-700">
            {incompleteCount + ocrCount}
          </p>
        </div>
      </div>

      <SyllabusRegistryClient rows={rows} syllabusUnits={syllabusUnits} />
    </div>
  );
}
