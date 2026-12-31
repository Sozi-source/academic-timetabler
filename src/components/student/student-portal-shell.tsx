'use client';

import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  UserRound,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link, { useLinkStatus } from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

import { studentPortalLogout } from '@/features/student-portal/actions';
import {
  isStudentPortalFeatureEnabled,
  type StudentPortalFeatureKey,
} from '@/features/student-portal/controls';
import type { StudentPortalIdentity } from '@/features/student-portal/types';
import { cn } from '@/lib/utils/cn';

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
  featureKey?: StudentPortalFeatureKey;
}

const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { label: 'Dashboard', href: '/student', icon: LayoutDashboard },
  { label: 'My Units', href: '/student/units', icon: BookOpenCheck, featureKey: 'my_units' },
  { label: 'Timetable', href: '/student/timetable', icon: CalendarDays, featureKey: 'timetable' },
  { label: 'Registration', href: '/student/unit-registration', icon: ClipboardCheck, featureKey: 'unit_registration' },
  { label: 'KNEC Exams', href: '/student/knec', icon: Award, featureKey: 'knec_exams' },
  { label: 'Attendance', href: '/student/attendance', icon: CalendarCheck2, featureKey: 'class_attendance' },
  { label: 'Documents', href: '/student/documents', icon: FileText, featureKey: 'documents' },
  { label: 'Profile', href: '/student/profile', icon: UserRound, featureKey: 'profile' },
];

interface MobileNavigationItem extends NavigationItem {
  tabKey: string;
}

const MOBILE_NAV_CANDIDATES: readonly MobileNavigationItem[] = [
  { label: 'Dashboard', href: '/student', icon: LayoutDashboard, tabKey: 'dashboard' },
  { label: 'Registration', href: '/student/unit-registration', icon: ClipboardCheck, tabKey: 'registration', featureKey: 'unit_registration' },
  { label: 'Timetable', href: '/student/timetable', icon: CalendarDays, tabKey: 'timetable', featureKey: 'timetable' },
  { label: 'KNEC Exams', href: '/student/knec', icon: Award, tabKey: 'knec', featureKey: 'knec_exams' },
  { label: 'Profile', href: '/student/profile', icon: UserRound, tabKey: 'profile', featureKey: 'profile' },
  { label: 'My Units', href: '/student/units', icon: BookOpenCheck, tabKey: 'units', featureKey: 'my_units' },
  { label: 'Documents', href: '/student/documents', icon: FileText, tabKey: 'documents', featureKey: 'documents' },
];

const MOBILE_GRID_CLASS_BY_COUNT: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
};

function getInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function NavigationProgress() {
  const { pending } = useLinkStatus();
  return pending ? <span className="portal-route-progress" aria-hidden="true" /> : null;
}

export function StudentPortalShell({
  student,
  children,
  isAdminPreview = false,
  studentId,
  activeTab = 'registration',
  lockNavigation = false,
}: {
  student: StudentPortalIdentity;
  children: ReactNode;
  isAdminPreview?: boolean;
  studentId?: string;
  activeTab?: string;
  lockNavigation?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const studentInitials = getInitials(student.fullName) || 'ST';
  const visibleNavItems = NAVIGATION_ITEMS.filter(
    (item) => !item.featureKey || isStudentPortalFeatureEnabled(student.portalControls, item.featureKey),
  );
  const visibleMobileItems = MOBILE_NAV_CANDIDATES.filter(
    (item) => !item.featureKey || isStudentPortalFeatureEnabled(student.portalControls, item.featureKey),
  ).slice(0, 4);
  const mobileGridColsClass = MOBILE_GRID_CLASS_BY_COUNT[visibleMobileItems.length + 1] ?? 'grid-cols-5';

  const getHref = (item: { href: string; tabKey?: string }) => {
    if (isAdminPreview && studentId) {
      const tab = item.tabKey || item.href.split('/').pop() || 'registration';
      return `/students/registry/${studentId}/portal-view?tab=${tab}`;
    }
    return item.href;
  };

  const isRouteActive = (href: string, tabKey?: string) => {
    if (isAdminPreview) {
      return activeTab === (tabKey || href.split('/').pop());
    }
    return pathname === href || (href !== '/student' && pathname.startsWith(`${href}/`));
  };

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0b4f4a] text-white">
      {/* Brand Header */}
      <div className="flex h-[4.5rem] items-center gap-3 border-b border-white/10 px-5 bg-[#0b4f4a]">
        <span className="flex size-[2.375rem] shrink-0 items-center justify-center rounded-[0.625rem] bg-[#ffd400] text-[#0b4f4a] font-black shadow-md">
          <GraduationCap className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-white">
            Imperial College
          </p>
          <p className="mt-0.5 text-[10px] font-semibold text-white/70">
            Student Portal
          </p>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <p className="mb-2.5 px-3 text-[10px] font-bold uppercase tracking-[0.08em] text-white/55">
          Academics
        </p>
        {visibleNavItems.map((item) => {
          const active = isRouteActive(item.href);
          const Icon = item.icon;
          const href = getHref(item);
          const locked = lockNavigation && !isAdminPreview && item.href !== '/student/profile';

          if (locked) {
            return (
              <div
                key={item.href}
                aria-disabled="true"
                title="Complete your profile to unlock"
                className="relative flex min-h-11 cursor-not-allowed items-center gap-3 rounded-xl border-l-[3px] border-l-transparent px-3.5 text-xs font-semibold text-white/40"
              >
                <span className="flex size-7 items-center justify-center rounded-lg text-white/35">
                  <Icon className="size-4.5" />
                </span>
                <span className="truncate">{item.label}</span>
                <Lock className="ml-auto size-3.5 shrink-0 text-white/40" aria-hidden="true" />
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'relative flex min-h-11 items-center gap-3 rounded-xl border-l-[3px] px-3.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98]',
                active
                  ? 'border-l-[#ffd400] bg-white/13 text-white font-bold shadow-xs'
                  : 'border-l-transparent text-white/80 hover:bg-white/8 hover:text-white'
              )}
            >
              <NavigationProgress />
              <span className="flex size-7 items-center justify-center rounded-lg text-white/80">
                <Icon className={cn('size-4.5', active ? 'text-[#ffd400]' : 'text-white/70')} />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Student Profile Card & Logout Footer */}
      <div className="border-t border-white/10 p-3 bg-[#0b4f4a]">
        <div className="flex items-center gap-3 rounded-xl bg-white/7 p-2.5 ring-1 ring-white/10 shadow-xs">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#fff8cc] text-xs font-bold text-[#0b4f4a]">
            {studentInitials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{student.fullName}</p>
            <p className="mt-0.5 truncate text-[10px] font-medium text-white/60">
              {student.admissionNumber}
            </p>
          </div>
          <form action={studentPortalLogout}>
            <button
              type="submit"
              aria-label="Sign out"
              title="Sign out"
              className="flex size-8 items-center justify-center rounded-lg text-white/60 transition hover:bg-white/10 hover:text-white active:scale-95"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  if (isAdminPreview) {
    return (
      <div className="w-full space-y-4">
        {children}
      </div>
    );
  }

  return (
    <div className="academic-portal min-h-screen bg-background">
      {/* Top Institutional Accent Line */}
      <div className="fixed inset-x-0 top-0 z-[60] h-1 bg-[#ffd400]" aria-hidden="true" />

      {/* Desktop Fixed Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--sidebar-width)] border-r border-border shadow-md lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      <div
        className={cn(
          'fixed inset-0 z-50 lg:hidden transition-[visibility] duration-300',
          mobileOpen ? 'visible' : 'invisible delay-300'
        )}
        aria-hidden={!mobileOpen}
      >
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className={cn(
            'absolute inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-300',
            mobileOpen ? 'opacity-100' : 'opacity-0'
          )}
        />
        <div
          className={cn(
            'relative h-full w-[19rem] max-w-[86vw] shadow-2xl transition-transform duration-300 ease-out',
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          {sidebarContent}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-xl bg-white/10 text-white transition active:scale-95"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      {/* Main Content Viewport */}
      <div className="min-w-0 lg:pl-[var(--sidebar-width)]">
        {/* Sticky Mobile/Desktop Top Header */}
        <header className="sticky top-0 z-30 flex h-[3.625rem] items-center justify-between border-b border-border bg-surface/95 px-3.5 shadow-2xs backdrop-blur-xl sm:px-6 lg:h-[4.625rem]">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="flex size-9 shrink-0 items-center justify-center rounded-[0.625rem] border border-border bg-surface text-primary-deep shadow-sm transition active:scale-95 lg:hidden"
            >
              <Menu className="size-[1.125rem]" />
            </button>
            {pathname !== '/student' && !lockNavigation && (
              <button
                type="button"
                onClick={() => router.back()}
                aria-label="Go back"
                title="Back"
                className="flex size-9 shrink-0 items-center justify-center rounded-[0.625rem] border border-border bg-surface text-primary-deep shadow-sm transition hover:bg-primary-subtle active:scale-95"
              >
                <ArrowLeft className="size-[1.125rem]" />
              </button>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-text-muted">
                Student Workspace
              </p>
              <p className="truncate text-xs font-semibold text-text-primary sm:text-sm">
                {student.fullName}
              </p>
            </div>
          </div>

          <span className="flex size-8 items-center justify-center rounded-full bg-[#fff8cc] text-[11px] font-bold text-[#0b4f4a] ring-2 ring-white lg:size-9 lg:text-xs shadow-xs">
            {studentInitials}
          </span>
        </header>

        {/* Main Content Body */}
        <main className="portal-page-content w-full max-w-[var(--content-max-width)] px-4 py-3.5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-7 lg:px-8 lg:pb-8">
          {children}
        </main>

        {/* Mobile Bottom Bar Navigation */}
        <nav
          aria-label="Quick navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] pr-[env(safe-area-inset-right,0px)] shadow-[0_-8px_30px_rgba(11,79,74,.08)] backdrop-blur-xl lg:hidden print:hidden"
        >
          <div className={cn('mx-auto grid min-h-[3.5rem] max-w-md', mobileGridColsClass)}>
            {visibleMobileItems.map((item) => {
              const active = isRouteActive(item.href, item.tabKey);
              const Icon = item.icon;
              const href = getHref(item);
              const locked = lockNavigation && !isAdminPreview && item.href !== '/student/profile';

              if (locked) {
                return (
                  <button
                    key={item.href}
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="Complete your profile to unlock"
                    className="relative flex min-h-12 min-w-0 w-full cursor-not-allowed flex-col items-center justify-center gap-1 overflow-hidden px-1 py-1.5 text-[10px] font-medium leading-tight text-text-muted/40"
                  >
                    <Icon aria-hidden="true" className="size-4.5 shrink-0" />
                    <span className="block w-full max-w-full truncate text-center">{item.label}</span>
                  </button>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-12 min-w-0 w-full flex-col items-center justify-center gap-1 overflow-hidden px-1 py-1.5 text-[10px] leading-tight transition active:scale-95',
                    active ? 'font-bold text-primary' : 'font-medium text-text-muted hover:text-text-primary'
                  )}
                >
                  <NavigationProgress />
                  {active && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-[#ffd400]" />}
                  <Icon aria-hidden="true" className={cn('size-4.5 shrink-0', active && 'stroke-[2.2]')} />
                  <span className="block w-full max-w-full truncate text-center">{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex min-h-12 min-w-0 w-full flex-col items-center justify-center gap-1 overflow-hidden px-1 py-1.5 text-[10px] font-medium leading-tight text-text-muted transition active:scale-95"
              aria-label="Open more navigation"
            >
              <Menu className="size-4.5 shrink-0" aria-hidden="true" />
              <span className="block w-full max-w-full truncate text-center">More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
