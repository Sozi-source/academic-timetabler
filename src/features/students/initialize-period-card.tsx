'use client';

import { ArrowRight, CalendarPlus, LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';

import { initializeStudentPeriodStatusesAction } from './period-status-actions';

interface InitializePeriodCardProps {
  targetPeriodId: string;
  targetPeriodCode: string;
  targetPeriodName: string;
  sourcePeriodId: string | null;
  sourcePeriodCode: string | null;
}

export function InitializePeriodCard({
  targetPeriodId,
  targetPeriodCode,
  targetPeriodName,
  sourcePeriodId,
  sourcePeriodCode,
}: InitializePeriodCardProps) {
  const router = useRouter();
  const [includeHistorical, setIncludeHistorical] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleInitialize() {
    startTransition(async () => {
      const result = await initializeStudentPeriodStatusesAction({
        targetPeriodId,
        sourcePeriodId,
        includeHistorical,
      });

      if (result.success) {
        toast.success(result.message);
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-800">
            <CalendarPlus className="size-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-text-primary">
              No student statuses initialized for {targetPeriodName} ({targetPeriodCode})
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-text-secondary">
              {sourcePeriodCode
                ? `${sourcePeriodCode} statuses are kept separate so historical numbers never leak into ${targetPeriodCode}.`
                : `Statuses for ${targetPeriodCode} are isolated from other semesters.`}{' '}
              Initialize this semester below to carry forward continuing students (In Class, On Attachment, Deferred, Suspended), then review completions and returning attachments in Rollover Review.
            </p>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 pt-1 text-xs text-text-secondary">
              <Checkbox
                checked={includeHistorical}
                onCheckedChange={(checked) => setIncludeHistorical(checked === true)}
                disabled={isPending}
                className="size-4"
              />
              <span>Also copy Completed, Dropped Out, and Graduated records</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button type="button" onClick={handleInitialize} disabled={isPending}>
            {isPending ? (
              <>
                <LoaderCircle className="size-3.5 animate-spin" />
                Initializing…
              </>
            ) : (
              `Initialize ${targetPeriodCode}`
            )}
          </Button>
          <Button asChild variant="outline">
            <Link href="/students/rollover" className="gap-1.5">
              Rollover review
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
