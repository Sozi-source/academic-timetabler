import { ArrowLeft, Award } from 'lucide-react';
import Link from 'next/link';

import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { requireHodAccess } from '@/features/auth/authorization';
import {
  HodKnecConsole,
  type HodKnecConsoleTab,
} from '@/features/knec/hod-knec-console';
import { getHodKnecDashboardData } from '@/features/knec/queries';

export const dynamic = 'force-dynamic';

const ALLOWED_TABS: readonly HodKnecConsoleTab[] = [
  'progress',
  'due',
  'bookings',
  'approvals',
  'catalog',
];

export default async function StudentsKnecPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; seriesId?: string; tab?: string }>;
}) {
  await requireHodAccess();
  const [data, params] = await Promise.all([
    getHodKnecDashboardData(),
    searchParams,
  ]);

  const initialTab = ALLOWED_TABS.includes(params.tab as HodKnecConsoleTab)
    ? (params.tab as HodKnecConsoleTab)
    : 'progress';

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        eyebrow="Student Lifecycle"
        title="KNEC Progress & Bookings"
        description="Track student KNEC modules, filter booked series, search by admission or index number, and export to Excel."
        icon={Award}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/students/registry"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary shadow-2xs transition hover:bg-surface-subtle"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>Student Registry</span>
            </Link>
          </div>
        }
      />

      {!data ? (
        <EmptyState
          icon={Award}
          title="No active department"
          description="Select an active department to manage KNEC series and student progression."
        />
      ) : (
        <HodKnecConsole
          data={data}
          initialSearch={params.search ?? ''}
          initialSeriesId={params.seriesId}
          initialTab={initialTab}
        />
      )}
    </div>
  );
}
