import {
  Archive,
  BookOpenCheck,
  FileCheck2,
  FileOutput,
  FileText,
  FileUp,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';

import {
  Badge,
} from '@/components/ui/badge';
import {
  MetricCard,
} from '@/components/ui/metric-card';
import {
  PageHeader,
} from '@/components/ui/page-header';
import {
  getWorkingAcademicPeriodContext,
} from '@/features/academic-periods/working-period-queries';
import {
  requireHodAccess,
} from '@/features/auth/authorization';
import {
  getCurriculumLibraryCountV54,
} from '@/features/teaching-documents/curriculum-library-v54/queries';
import {
  getTeachingDocumentAdminCounts,
} from '@/features/teaching-documents/queries';
import {
  getAssessmentMilestones,
} from '@/features/teaching-documents/assessment-milestones';
import {
  AssessmentMilestonesCard,
} from '@/features/teaching-documents/assessment-milestones-card';
import {
  ProgramOfActivitiesCard,
} from '@/features/teaching-documents/program-of-activities/program-of-activities-card';
import {
  getSemesterProgramOfActivitiesInfo,
} from '@/features/teaching-documents/program-of-activities/queries';

export default async function TeachingDocumentsPage() {
  await requireHodAccess();

  const [curriculumDocuments, workingContext] = await Promise.all([
    getCurriculumLibraryCountV54(),
    getWorkingAcademicPeriodContext(),
  ]);

  const workingPeriod = workingContext.workingPeriod;
  const workingPeriodId = workingPeriod?.id ?? null;

  const [counts, milestones, programInfo] = await Promise.all([
    getTeachingDocumentAdminCounts(workingPeriodId),
    getAssessmentMilestones(workingPeriodId),
    getSemesterProgramOfActivitiesInfo(workingPeriodId),
  ]);

  const otherPeriods = workingContext.periods.filter(
    (period) => period.id !== workingPeriodId,
  );

  return (
    <div className="admin-screen space-y-5">
      <PageHeader
        eyebrow="Curriculum & QA"
        title="Teaching Documents"
        icon={FileText}
        context={
          workingPeriod ? (
            <Badge variant={workingPeriod.status === 'active' ? 'info' : 'warning'}>
              Working semester: {workingPeriod.code} · {workingPeriod.name}
            </Badge>
          ) : null
        }
        backHref="/dashboard"
        backLabel="Dashboard"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/teaching-documents/curriculum"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
            >
              <BookOpenCheck className="size-3.5" aria-hidden="true" />
              Curriculum
            </Link>

            <Link
              href="/teaching-documents/releases"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
            >
              <FileOutput className="size-3.5" aria-hidden="true" />
              Releases
            </Link>

            <Link
              href="/teaching-documents/review"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
            >
              <FileCheck2 className="size-3.5" aria-hidden="true" />
              Review
              {counts.submitted > 0 ? (
                <span className="rounded-full bg-warning-surface px-1.5 py-0.2 text-[9px] font-bold text-warning">
                  {counts.submitted}
                </span>
              ) : null}
            </Link>

            <Link
              href="/teaching-documents/qa-export"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
            >
              <Archive className="size-3.5" aria-hidden="true" />
              QA ZIP Export
            </Link>
          </div>
        }
      />

      {/* 4-Metric Telemetry Strip */}
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Curriculum library"
          value={String(curriculumDocuments)}
          description="Outlines and schemes"
          icon={ShieldCheck}
          status="Controlled"
        />

        <MetricCard
          label="Awaiting review"
          value={String(counts.submitted)}
          description="Trainer submissions"
          icon={FileCheck2}
          status={counts.submitted > 0 ? 'Action' : 'Clear'}
        />

        <MetricCard
          label="Active records"
          value={String(counts.documents)}
          description="Teaching documents"
          icon={FileText}
        />

        <MetricCard
          label="Master templates"
          value={String(counts.activeTemplates)}
          description="Standard TVET templates"
          icon={BookOpenCheck}
        />
      </section>

      {/* College Assessment Milestones & Dates Setup */}
      <AssessmentMilestonesCard
        milestones={milestones}
        academicPeriodId={workingPeriodId}
        academicPeriodCode={workingPeriod?.code ?? null}
        academicPeriodName={workingPeriod?.name ?? null}
        isPeriodCustomized={programInfo.source === 'period'}
        isReadOnly={workingContext.isReadOnlyPeriod}
      />

      <ProgramOfActivitiesCard
        academicPeriodId={workingPeriodId}
        academicPeriodCode={workingPeriod?.code ?? null}
        academicPeriodName={workingPeriod?.name ?? null}
        source={programInfo.source}
        activities={programInfo.activities}
        otherPeriods={otherPeriods}
        isReadOnly={workingContext.isReadOnlyPeriod}
      />

      {/* 5 Core Operational Workspaces */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Link
          href="/teaching-documents/curriculum"
          className="group rounded-xl border border-border bg-surface p-4 shadow-2xs transition hover:border-border-strong hover:bg-surface-subtle/40"
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition group-hover:scale-105">
            <BookOpenCheck className="size-4.5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs font-bold text-text-primary group-hover:text-primary transition-colors">
            Curriculum Library
          </p>
        </Link>

        <Link
          href="/teaching-documents/releases"
          className="group rounded-xl border border-border bg-surface p-4 shadow-2xs transition hover:border-border-strong hover:bg-surface-subtle/40"
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition group-hover:scale-105">
            <FileOutput className="size-4.5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs font-bold text-text-primary group-hover:text-primary transition-colors">
            Student Releases
          </p>
        </Link>

        <Link
          href="/teaching-documents/review"
          className="group rounded-xl border border-border bg-surface p-4 shadow-2xs transition hover:border-border-strong hover:bg-surface-subtle/40"
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700 transition group-hover:scale-105">
            <FileCheck2 className="size-4.5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs font-bold text-text-primary group-hover:text-amber-700 transition-colors">
            Review Queue
          </p>
        </Link>

        <Link
          href="/teaching-documents/curriculum/individual-upload"
          className="group rounded-xl border border-border bg-surface p-4 shadow-2xs transition hover:border-border-strong hover:bg-surface-subtle/40"
        >
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition group-hover:scale-105">
            <FileUp className="size-4.5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs font-bold text-text-primary group-hover:text-primary transition-colors">
            Curriculum Upload
          </p>
        </Link>
      </section>
    </div>
  );
}
