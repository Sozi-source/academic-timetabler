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
}: InitializePeriodCardProps) {
  const router = useRouter();
  const [includeHistorical, setIncludeHistorical] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleInitialize() {
    startTransition(async () => {
      const result = await initializeStudentPeriodStatusesAction({
        targetPeriodId,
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
    <Card className="p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-800">
            <CalendarPlus className="size-4" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-text-primary">
              {targetPeriodCode} not initialized
            </h2>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-text-secondary">
              <Checkbox
                checked={includeHistorical}
                onCheckedChange={(checked) => setIncludeHistorical(checked === true)}
                disabled={isPending}
                className="size-4"
              />
              <span>Include Completed, Dropped Out &amp; Graduated</span>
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
