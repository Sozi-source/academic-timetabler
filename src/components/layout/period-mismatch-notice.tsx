'use client';

import { ArrowRightLeft, Info, X } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { setWorkingAcademicPeriodAction } from '@/features/academic-periods/working-period-actions';
import type { WorkingAcademicPeriodSummary } from '@/features/academic-periods/working-period-types';

import { stripPeriodQueryParams } from './working-semester-switcher';

export function PeriodMismatchNotice({
  requestedPeriod,
  workingPeriod,
}: {
  requestedPeriod: WorkingAcademicPeriodSummary;
  workingPeriod: WorkingAcademicPeriodSummary;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function cleanUrl() {
    if (typeof window === 'undefined') return;
    const cleaned = stripPeriodQueryParams(pathname, window.location.search);
    if (cleaned) {
      router.replace(cleaned, { scroll: false });
    }
  }

  function handleSwitchToRequested() {
    startTransition(async () => {
      const result = await setWorkingAcademicPeriodAction(requestedPeriod.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(
        `Working semester switched to ${requestedPeriod.code} (${requestedPeriod.name})`,
      );
      cleanUrl();
      router.refresh();
    });
  }

  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p className="leading-5">
          This link referenced{' '}
          <span className="font-bold">
            {requestedPeriod.code} ({requestedPeriod.name})
          </span>
          , but your page remains locked to your Working Semester{' '}
          <span className="font-bold">
            {workingPeriod.code} ({workingPeriod.name})
          </span>
          .
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={handleSwitchToRequested}
          className="h-8 border-amber-400 bg-white text-xs text-amber-950 hover:bg-amber-100"
          leadingIcon={<ArrowRightLeft className="size-3.5" aria-hidden="true" />}
        >
          {isPending
            ? 'Switching…'
            : `Switch to ${requestedPeriod.code}`}
        </Button>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={isPending}
          onClick={() => {
            cleanUrl();
            router.refresh();
          }}
          className="h-8 text-xs text-amber-900 hover:bg-amber-100"
          leadingIcon={<X className="size-3.5" aria-hidden="true" />}
        >
          Keep {workingPeriod.code}
        </Button>
      </div>
    </div>
  );
}
