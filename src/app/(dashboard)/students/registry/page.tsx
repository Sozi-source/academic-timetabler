import { Award, FileUp } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { ReportingSyncDialog } from '@/features/student-reporting-sync/reporting-sync-dialog';
import { InitializePeriodCard } from '@/features/students/initialize-period-card';
import { getPeriodStudentData } from '@/features/students/period-status-queries';
import { getRegistryCohortOptions } from '@/features/students/queries';
import { StudentRegistryTable } from '@/features/students/student-registry-table';

export const dynamic = 'force-dynamic';

export default async function StudentRegistryPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireHodAccess();
  const [workingContext, params] = await Promise.all([
    getWorkingAcademicPeriodContext(),
    searchParams,
  ]);
  const workingPeriod = workingContext.workingPeriod;
  const livePeriod = workingContext.livePeriod;
  const allowed = ['active', 'deferred', 'dropped_out', 'suspended', 'completed', 'graduated'] as const;
  const status = allowed.includes(params.status as (typeof allowed)[number]) ? params.status as (typeof allowed)[number] : undefined;

  const [periodData, cohorts] = await Promise.all([
    getPeriodStudentData(workingPeriod?.id ?? null, workingPeriod?.status ?? null),
    getRegistryCohortOptions(),
  ]);
  const students = periodData.students;

  return (
    <div className="space-y-3">
      <PageHeader
        backHref="/students"
        backLabel="Students"
        eyebrow="Student Lifecycle"
        title="Student registry"
        context={
          <div className="flex flex-wrap items-center gap-1.5">
            {workingPeriod ? (
              <Badge variant={workingPeriod.status === 'active' ? 'success' : 'warning'}>
                {workingPeriod.code} · {workingPeriod.status}
              </Badge>
            ) : null}
            <Badge variant="neutral">{students.length} records</Badge>
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/students/knec"
              className="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary shadow-2xs transition hover:bg-surface-subtle"
            >
              <Award className="size-3.5 text-primary" aria-hidden="true" />
              <span>KNEC Progress</span>
            </Link>
            <ReportingSyncDialog />
            <Link
              href="/students/registry/import"
              className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-primary-hover active:scale-95"
            >
              <FileUp className="size-3.5" />
              <span>Import students</span>
            </Link>
          </div>
        }
      />

      {!periodData.isInitialized && workingPeriod && workingPeriod.status !== 'archived' ? (
        <InitializePeriodCard
          targetPeriodId={workingPeriod.id}
          targetPeriodCode={workingPeriod.code}
          targetPeriodName={workingPeriod.name}
          sourcePeriodId={livePeriod?.id ?? null}
          sourcePeriodCode={livePeriod?.code ?? null}
        />
      ) : (
        <StudentRegistryTable students={students} cohorts={cohorts} initialStatus={status} />
      )}
    </div>
  );
}
