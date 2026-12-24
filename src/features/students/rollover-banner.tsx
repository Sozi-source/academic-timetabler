import { ArrowRight, CalendarCheck2 } from 'lucide-react';
import Link from 'next/link';

import type { RolloverAlertSummary } from './rollover';

export function RolloverAlertBanner({ summary }: { summary: RolloverAlertSummary }) {
  if (summary.staleCohortActiveCount === 0 && summary.finalAttachmentCount === 0) {
    return null;
  }

  const periodLabel = summary.activePeriodCode || summary.activePeriodName || 'Current period';
  const parts: string[] = [];
  if (summary.finalAttachmentCount > 0) {
    parts.push(`${summary.finalAttachmentCount} final attachment`);
  }
  if (summary.staleCohortActiveCount > 0) {
    parts.push(`${summary.staleCohortActiveCount} ended cohorts`);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-50 px-3.5 py-2.5 text-amber-950">
      <div className="flex items-center gap-2 text-xs">
        <CalendarCheck2 className="size-4 shrink-0 text-amber-700" aria-hidden="true" />
        <span>
          <span className="font-bold">Rollover ({periodLabel}):</span> {parts.join(' · ')}
        </span>
      </div>
      <Link
        href="/students/rollover"
        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-amber-900 px-3 text-xs font-semibold text-white transition hover:bg-amber-800"
      >
        Review
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
