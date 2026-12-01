import { ArrowLeft, KeyRound, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';

import { PageHeader } from '@/components/ui/page-header';
import { requireHodAccess } from '@/features/auth/authorization';
import { PortalControlCentre } from '@/features/portal-control-centre/portal-control-centre';
import { getPortalControlCentreData } from '@/features/portal-control-centre/queries';

export const dynamic = 'force-dynamic';

export default async function StudentPortalControlsPage() {
  const profile = await requireHodAccess();
  const data = await getPortalControlCentreData(profile);

  return (
    <div className="space-y-4 pb-12">
      <PageHeader
        title="Portal Control Centre"
        icon={SlidersHorizontal}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/students/access"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text-secondary shadow-2xs transition hover:bg-surface-subtle"
            >
              <KeyRound className="size-3.5 text-text-muted" aria-hidden="true" />
              <span>Student PINs</span>
            </Link>
            <Link
              href="/students"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-semibold text-text-secondary shadow-2xs transition hover:bg-surface-subtle"
            >
              <ArrowLeft className="size-3.5 text-text-muted" aria-hidden="true" />
              <span>Students Hub</span>
            </Link>
          </div>
        }
      />

      <PortalControlCentre data={data} />
    </div>
  );
}
