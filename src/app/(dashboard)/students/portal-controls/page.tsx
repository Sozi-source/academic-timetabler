import { ArrowLeft, KeyRound, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';

import { PageHeader } from '@/components/ui/page-header';
import { requireHodAccess } from '@/features/auth/authorization';
import { getStudentPortalControlsState } from '@/features/student-portal/controls-queries';
import { StudentPortalControlsManager } from '@/features/student-portal/portal-controls-manager';

export const dynamic = 'force-dynamic';

export default async function StudentPortalControlsPage() {
  const profile = await requireHodAccess();
  const state = await getStudentPortalControlsState(profile.activeDepartmentId);

  return (
    <div className="space-y-5 pb-12">
      <PageHeader
        eyebrow="Permission Control Center"
        title="Student Portal Visibility Controls"
        icon={SlidersHorizontal}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/students/access"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <KeyRound className="size-3.5 text-slate-500" aria-hidden="true" />
              <span>Student Access &amp; PINs</span>
            </Link>
            <Link
              href="/students"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <ArrowLeft className="size-3.5 text-slate-500" aria-hidden="true" />
              <span>Students Hub</span>
            </Link>
          </div>
        }
      />

      <StudentPortalControlsManager
        departmentName={profile.departmentName || 'Active Department'}
        initialControls={state.controls}
        lastUpdatedAt={state.lastUpdatedAt}
        tableAvailable={state.tableAvailable}
      />
    </div>
  );
}
