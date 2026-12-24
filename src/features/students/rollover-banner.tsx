import { ArrowRight, CalendarCheck2 } from 'lucide-react';
import Link from 'next/link';

import type { RolloverAlertSummary } from './rollover';

export function RolloverAlertBanner({ summary }: { summary: RolloverAlertSummary }) {
  if (summary.staleCohortActiveCount === 0 && summary.finalAttachmentCount === 0) {
    return null;
  }

  const periodLabel = summary.activePeriodCode || summary.activePeriodName || 'the current period';
  const parts: string[] = [];
  if (summary.finalAttachmentCount > 0) {
    parts.push(
      `${summary.finalAttachmentCount} student${summary.finalAttachmentCount === 1 ? '' : 's'} on final attachment`,
    );
  }
  if (summary.staleCohortActiveCount > 0) {
    parts.push(
      `${summary.staleCohortActiveCount} active student${summary.staleCohortActiveCount === 1 ? '' : 's'} in ended cohorts`,
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-amber-950 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2.5">
        <CalendarCheck2 className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p className="text-xs leading-relaxed">
          <span className="font-bold">Semester rollover review needed ({periodLabel}):</span>{' '}
          {parts.join(' · ')}. Preview and confirm status updates without manual row-by-row edits.
        </p>
      </div>
      <Link
        href="/students/rollover"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-lg bg-amber-900 px-3 text-xs font-semibold text-white transition hover:bg-amber-800 sm:self-center"
      >
        Review rollover
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
