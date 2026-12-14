import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';

import { ServiceWorkerRegistration } from '@/components/pwa/service-worker-registration';
import {
  StaffShell,
} from '@/components/staff/staff-shell';
import { WorkingSemesterProvider } from '@/components/layout/working-semester-context';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import type { WorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-types';
import {
  requireTrainerAccess,
} from '@/features/auth/authorization';
import { isExternalTrainerSession } from '@/features/trainer-access/external-trainer-session';

export const metadata: Metadata = {
  title: 'Trainer Portal',
  description: 'Imperial College staff teaching workspace.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/favicon.ico', sizes: 'any' },
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      {
        url: '/icons/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
  appleWebApp: {
    capable: true,
    title: 'Trainer Portal',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#075b52',
};

const FALLBACK_WORKING_PERIOD_CONTEXT: WorkingAcademicPeriodContext = {
  periods: [],
  workingPeriod: null,
  livePeriod: null,
  isNonLiveWorkingPeriod: false,
  isReadOnlyPeriod: false,
};

export default async function StaffLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const profile = await requireTrainerAccess();

  if (profile.role === 'trainer' && await isExternalTrainerSession(profile.id)) {
    redirect('/external-trainer/units');
  }

  const workingPeriodContext = await getWorkingAcademicPeriodContext().catch(
    () => FALLBACK_WORKING_PERIOD_CONTEXT,
  );

  return (
    <WorkingSemesterProvider value={workingPeriodContext}>
      <ServiceWorkerRegistration />
      <StaffShell
        profile={
          profile
        }
      >
        {
          children
        }
      </StaffShell>
    </WorkingSemesterProvider>
  );
}
