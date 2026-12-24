import { ArrowLeft, CalendarCheck2, RefreshCw } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { requireHodAccess } from '@/features/auth/authorization';
import { getSemesterRolloverData } from '@/features/students/rollover';
import { RolloverWorkspace } from '@/features/students/rollover-workspace';

export const dynamic = 'force-dynamic';

export default async function StudentRolloverPage() {
  await requireHodAccess();
  const data = await getSemesterRolloverData();

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Student Lifecycle"
        title="Semester rollover review"
        icon={CalendarCheck2}
        context={
          <Badge variant={data.totalPendingAttention > 0 ? 'warning' : 'success'}>
            {data.activePeriod
              ? `${data.activePeriod.code} · ${data.activePeriod.status}`
              : 'No active period'}{' '}
            · {data.totalPendingAttention} to review
          </Badge>
        }
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/students/status"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
            >
              <ArrowLeft className="size-3.5" />
              Update statuses
            </Link>
            <Link
              href="/students/rollover"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
            >
              <RefreshCw className="size-3.5" />
              Refresh
            </Link>
          </div>
        }
      />

      <RolloverWorkspace
        targetPeriodId={data.isPeriodSnapshotBacked ? data.activePeriod?.id ?? null : null}
        activePeriodName={data.activePeriod?.name ?? null}
        activePeriodCode={data.activePeriod?.code ?? null}
        periodStatus={data.activePeriod?.status ?? null}
        finalAttachmentCandidates={data.finalAttachmentCandidates}
        returningAttachmentCandidates={data.returningAttachmentCandidates}
        expiredCohortInClassCandidates={data.expiredCohortInClassCandidates}
        deferredReviewCandidates={data.deferredReviewCandidates}
      />
    </div>
  );
}
