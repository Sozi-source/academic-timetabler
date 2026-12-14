'use client';

import { AlertTriangle, Lock, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';

import { setWorkingAcademicPeriodAction } from '@/features/academic-periods/working-period-actions';

import { useWorkingSemester } from './working-semester-context';
import { stripPeriodQueryParams } from './working-semester-switcher';

export function WorkingSemesterBanner() {
  const { workingPeriod, livePeriod, isNonLiveWorkingPeriod, isReadOnlyPeriod } =
    useWorkingSemester();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleResetToLive() {
    if (!livePeriod) return;
    startTransition(async () => {
      const result = await setWorkingAcademicPeriodAction(livePeriod.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(`Switched back to Live semester (${livePeriod.code})`);
      const cleanedUrl =
        typeof window !== 'undefined'
          ? stripPeriodQueryParams(pathname, window.location.search)
          : null;
      if (cleanedUrl) {
        router.replace(cleanedUrl, { scroll: false });
      }
      router.refresh();
    });
  }

  if (!workingPeriod) {
    if (pathname.startsWith('/timetable/academic-periods')) {
      return null;
    }

    return (
      <div
        role="status"
        className="border-b border-amber-300 bg-amber-50 px-[var(--content-gutter)] py-2 text-xs text-amber-950"
      >
        <div className="mx-auto flex max-w-[var(--content-max-width)] flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span className="font-semibold">
              No active or planned Academic Period is available.
            </span>
          </div>
          <Link
            href="/timetable/academic-periods"
            className="inline-flex h-7 items-center rounded-lg border border-amber-400 bg-white px-2.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
          >
            Configure periods
          </Link>
        </div>
      </div>
    );
  }

  const isClosed = isReadOnlyPeriod || workingPeriod.status === 'closed';
  if (!isNonLiveWorkingPeriod || !isClosed) {
    return null;
  }

  return (
    <div
      role="status"
      className="border-b border-sky-300 bg-sky-50 px-[var(--content-gutter)] py-2 text-xs text-sky-950"
    >
      <div className="mx-auto flex max-w-[var(--content-max-width)] flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Lock className="size-4 shrink-0 text-sky-700" aria-hidden="true" />

          <p className="min-w-0 leading-snug">
            <span className="font-bold">
              Viewing Closed Semester: {workingPeriod.code} ({workingPeriod.name})
            </span>
            <span className="ml-1.5 text-sky-900">
              · Read-only for timetable generation.
            </span>
          </p>
        </div>

        {livePeriod ? (
          <button
            type="button"
            disabled={isPending}
            onClick={handleResetToLive}
            className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400 bg-white px-2.5 text-xs font-semibold text-sky-950 shadow-2xs transition hover:bg-sky-100 disabled:opacity-60"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>{isPending ? 'Switching…' : `Switch back to Live (${livePeriod.code})`}</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
