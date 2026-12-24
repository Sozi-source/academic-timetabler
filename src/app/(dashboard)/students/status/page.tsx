import { ArrowLeft, CalendarCheck2, RefreshCw, UsersRound } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { InitializePeriodCard } from '@/features/students/initialize-period-card';
import { getPeriodStudentData } from '@/features/students/period-status-queries';
import { getRolloverAlertSummary } from '@/features/students/rollover';
import { RolloverAlertBanner } from '@/features/students/rollover-banner';
import { InlineStatusUpdater } from '@/features/students/inline-status-updater';

export const dynamic = 'force-dynamic';

export default async function StudentStatusPage() {
  await requireHodAccess();
  const workingContext = await getWorkingAcademicPeriodContext();
  const workingPeriod = workingContext.workingPeriod;
  const livePeriod = workingContext.livePeriod;

  const [periodData, rolloverAlert] = await Promise.all([
    getPeriodStudentData(workingPeriod?.id ?? null, workingPeriod?.status ?? null),
    getRolloverAlertSummary(),
  ]);

  const students = periodData.students;
  const isReadOnly = workingPeriod?.status === 'archived';

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Student Lifecycle"
        title="Update student statuses"
        icon={UsersRound}
        context={
          <div className="flex flex-wrap items-center gap-1.5">
            {workingPeriod ? (
              <Badge variant={workingPeriod.status === 'active' ? 'success' : 'warning'}>
                {workingPeriod.code} · {workingPeriod.status}
              </Badge>
            ) : null}
            <Badge variant="neutral">{students.length} students</Badge>
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/students"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
            >
              <ArrowLeft className="size-3.5" />
              Students
            </Link>
            <Link
              href="/students/rollover"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
            >
              <CalendarCheck2 className="size-3.5" />
              Rollover review
            </Link>
            <Link
              href="/students/status"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
            >
              <RefreshCw className="size-3.5" />
              Refresh
            </Link>
          </div>
        }
      />

      <RolloverAlertBanner summary={rolloverAlert} />

      {!periodData.isInitialized && workingPeriod && workingPeriod.status !== 'archived' ? (
        <InitializePeriodCard
          targetPeriodId={workingPeriod.id}
          targetPeriodCode={workingPeriod.code}
          targetPeriodName={workingPeriod.name}
          sourcePeriodId={livePeriod?.id ?? null}
          sourcePeriodCode={livePeriod?.code ?? null}
        />
      ) : (
        <InlineStatusUpdater
          students={students}
          academicPeriodId={periodData.isSnapshotBacked ? workingPeriod?.id ?? null : null}
          periodCode={workingPeriod?.code ?? null}
          periodStatus={workingPeriod?.status ?? null}
          readOnly={isReadOnly}
        />
      )}
    </div>
  );
}
