import type { ReactNode } from 'react';

import { DashboardShell } from '@/components/layout/dashboard-shell';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [profile, workingPeriodContext] = await Promise.all([
    requireHodAccess(),
    getWorkingAcademicPeriodContext(),
  ]);

  return (
    <DashboardShell
      profile={profile}
      workingPeriodContext={workingPeriodContext}
    >
      {children}
    </DashboardShell>
  );
}
