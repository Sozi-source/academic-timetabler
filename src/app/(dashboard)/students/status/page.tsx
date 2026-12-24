import { ArrowLeft, CalendarCheck2, RefreshCw, UsersRound } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { requireHodAccess } from '@/features/auth/authorization';
import { getStudents } from '@/features/students/queries';
import { getRolloverAlertSummary } from '@/features/students/rollover';
import { RolloverAlertBanner } from '@/features/students/rollover-banner';
import { InlineStatusUpdater } from '@/features/students/inline-status-updater';

export const dynamic = 'force-dynamic';

export default async function StudentStatusPage() {
  await requireHodAccess();
  const [students, rolloverAlert] = await Promise.all([
    getStudents(),
    getRolloverAlertSummary(),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Student Lifecycle"
        title="Update student statuses"
        icon={UsersRound}
        context={<Badge variant="neutral">{students.length} students</Badge>}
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

      <InlineStatusUpdater students={students} />
    </div>
  );
}
