import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ClipboardCheck, Sparkles } from 'lucide-react';
import Link from 'next/link';

import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { ReadinessDashboard } from '@/features/scheduling-readiness/readiness-dashboard';
import { getSchedulingReadiness } from '@/features/scheduling-readiness/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Timetable Readiness',
  description: 'Validate units, allocations, rooms and workloads before timetable generation.',
};

export default async function TimetableReadinessPage({ searchParams }: { searchParams: Promise<{ academicPeriodId?: string; period?: string }> }) {
  await requireHodAccess();
  const [workingContext, params] = await Promise.all([getWorkingAcademicPeriodContext(), searchParams]);
  const workingPeriod = workingContext.workingPeriod;

  if (!workingPeriod) {
    redirect('/timetable/academic-periods');
  }

  const requestedId = params.academicPeriodId ?? params.period;
  const requestedPeriod =
    requestedId && requestedId !== workingPeriod.id
      ? workingContext.periods.find((period) => period.id === requestedId) ?? null
      : null;

  const readiness = await getSchedulingReadiness(workingPeriod.id);
  if (!readiness) redirect('/timetable/academic-periods');

  return (
    <div className="admin-screen space-y-6">
      <PageHeader
        eyebrow="Step 1 of 4"
        title="Check your setup"
        icon={ClipboardCheck}
        backHref="/timetable"
        backLabel="Timetabling"
        context={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={workingPeriod.status === 'active' ? 'success' : workingPeriod.status === 'planned' ? 'warning' : 'neutral'}>
              {workingPeriod.code}
            </Badge>
            <span className="text-sm text-text-muted">{readiness.academicPeriodName}</span>
          </div>
        }
        actions={
          <Link
            href="/timetable/generator"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            Go to Generator
          </Link>
        }
      />
      {requestedPeriod ? (
        <PeriodMismatchNotice requestedPeriod={requestedPeriod} workingPeriod={workingPeriod} />
      ) : null}
      <ReadinessDashboard readiness={readiness} />
    </div>
  );
}
