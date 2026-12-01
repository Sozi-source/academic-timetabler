import { ArrowLeft, EyeOff } from 'lucide-react';
import Link from 'next/link';

export function StudentPortalFeatureHidden({
  sectionName,
}: {
  sectionName: string;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-6 text-center shadow-2xs sm:p-8">
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-surface-subtle text-text-muted border border-border">
        <EyeOff className="size-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-base font-bold text-text-primary sm:text-lg">
        {sectionName} is currently hidden
      </h1>
      <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
        Your department administrator has temporarily hidden this section from the Student Portal.
        Please check back later or contact your department office if you need assistance.
      </p>
      <div className="mt-5 flex justify-center">
        <Link
          href="/student"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white shadow-xs transition hover:bg-primary-hover active:scale-95"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to Student Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
