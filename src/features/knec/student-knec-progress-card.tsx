import { Award, CheckCircle2, ChevronRight, ClipboardList, Clock } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

import type { StudentKnecSummary } from './types';

function overallVariant(status: StudentKnecSummary['overallStatus']) {
  if (status === 'completed') return 'success' as const;
  if (status === 'booked') return 'institutional' as const;
  if (status === 'resit_pending') return 'warning' as const;
  return 'neutral' as const;
}

function overallLabel(status: StudentKnecSummary['overallStatus']) {
  switch (status) {
    case 'completed':
      return 'KNEC Completed';
    case 'booked':
      return 'Booked in Series';
    case 'resit_pending':
      return 'Resit Pending';
    case 'in_progress':
      return 'In Progress';
    default:
      return 'Not Started';
  }
}

function moduleVariant(status: string) {
  if (status === 'completed' || status === 'exempt') return 'success' as const;
  if (status === 'booked') return 'institutional' as const;
  if (status === 'resit') return 'warning' as const;
  return 'neutral' as const;
}

function moduleLabel(status: string) {
  if (status === 'completed') return 'Completed';
  if (status === 'exempt') return 'Exempt';
  if (status === 'booked') return 'Booked';
  if (status === 'resit') return 'Resit';
  return 'Pending';
}

function bookingStatusLabel(status: string) {
  switch (status) {
    case 'submitted':
      return 'Submitted';
    case 'hod_cleared':
      return 'HOD Cleared';
    case 'registered_knec':
      return 'Registered with KNEC';
    case 'sat':
      return 'Sat Exam';
    case 'results_recorded':
      return 'Results Recorded';
    default:
      return status.replaceAll('_', ' ');
  }
}

export function StudentKnecProgressCard({
  summary,
  actionHref,
  actionLabel,
  embedded = false,
}: {
  summary: StudentKnecSummary;
  actionHref?: string;
  actionLabel?: string;
  embedded?: boolean;
}) {
  const activeBookings = summary.bookings.filter((b) => b.bookingStatus !== 'cancelled').slice(0, 4);

  const content = (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Award className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold text-text-primary">
              KNEC Examination Progress · {summary.equivalentTrackLabel}
            </p>
            <p className="text-[11px] text-text-muted">
              KNEC Index:{' '}
              <span className="font-mono font-semibold text-text-primary">
                {summary.knecIndexNumber || 'Not assigned'}
              </span>{' '}
              · {summary.completedCount}/{summary.requiredCount} modules ({summary.completionPercent}%)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={overallVariant(summary.overallStatus)}>
            {overallLabel(summary.overallStatus)}
          </Badge>
          {actionHref && actionLabel ? (
            <Link
              href={actionHref}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-border-strong bg-surface px-2.5 text-[11px] font-semibold text-text-primary transition hover:bg-surface-subtle"
            >
              <span>{actionLabel}</span>
              <ChevronRight className="size-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      {summary.modules.length === 0 ? (
        <p className="text-xs text-text-muted">
          No KNEC module rules configured for {summary.programmeCode}.
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {summary.modules.map((item) => (
            <div
              key={item.module.id}
              className="flex flex-col justify-between gap-1.5 rounded-lg border border-border bg-surface-subtle/50 p-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-text-primary">
                    {item.module.moduleCode}
                  </p>
                  <p className="line-clamp-1 text-[11px] text-text-muted">
                    {item.module.title}
                  </p>
                </div>
                <Badge variant={moduleVariant(item.status)} className="shrink-0 text-[10px]">
                  {moduleLabel(item.status)}
                </Badge>
              </div>

              <div className="text-[10.5px] text-text-muted">
                {item.status === 'completed' || item.status === 'exempt' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
                    <span>
                      {item.completedSeriesName ? `Passed · ${item.completedSeriesName}` : 'Cleared'}
                    </span>
                  </span>
                ) : item.status === 'booked' ? (
                  <span className="inline-flex items-center gap-1 text-primary-deep">
                    <Clock className="size-3 shrink-0" aria-hidden="true" />
                    <span>{item.activeSeriesName ?? 'Active booking'}</span>
                  </span>
                ) : item.status === 'resit' ? (
                  <span className="font-medium text-amber-800">
                    Referred:{' '}
                    {item.resitPaperCodes.length > 0 ? item.resitPaperCodes.join(', ') : 'Pending'}
                  </span>
                ) : (
                  <span>Not yet booked</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeBookings.length > 0 ? (
        <div className="space-y-1.5 border-t border-border pt-2.5">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-text-muted">
            <ClipboardList className="size-3" aria-hidden="true" />
            <span>KNEC Series Bookings</span>
          </p>
          <div className="divide-y divide-border rounded-lg border border-border bg-surface">
            {activeBookings.map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-text-primary">{booking.seriesName}</span>
                  <span className="font-mono text-[11px] text-text-muted">
                    {Array.from(new Set(booking.papers.map((p) => p.moduleCode))).join(', ')}
                  </span>
                  {booking.clearanceRef ? (
                    <span className="font-mono text-[10.5px] text-text-muted">
                      · {booking.clearanceRef}
                    </span>
                  ) : null}
                </div>
                <Badge variant="neutral" className="text-[10px]">
                  {bookingStatusLabel(booking.bookingStatus)}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );

  if (embedded) return content;

  return <Card className="p-4 sm:p-5">{content}</Card>;
}
