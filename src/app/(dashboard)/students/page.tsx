import { AlertTriangle, ArrowLeft, Award, BarChart3, BookOpenCheck, CalendarCheck2, CheckCircle2, FileUp, GraduationCap, History, Paperclip, RefreshCw, SlidersHorizontal, UsersRound } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { MetricCard } from '@/components/ui/metric-card';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { InitializePeriodCard } from '@/features/students/initialize-period-card';
import { getPeriodStudentData } from '@/features/students/period-status-queries';
import { getRolloverAlertSummary } from '@/features/students/rollover';
import { RolloverAlertBanner } from '@/features/students/rollover-banner';

export default async function StudentsModulePage() {
  await requireHodAccess();
  const workingContext = await getWorkingAcademicPeriodContext();
  const workingPeriod = workingContext.workingPeriod;
  const livePeriod = workingContext.livePeriod;

  const [periodData, rolloverAlert] = await Promise.all([
    getPeriodStudentData(workingPeriod?.id ?? null, workingPeriod?.status ?? null),
    getRolloverAlertSummary(),
  ]);
  const summary = periodData.summary;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Module 02"
        title="Student Lifecycle"
        icon={GraduationCap}
        context={
          workingPeriod ? (
            <Badge variant={workingPeriod.status === 'active' ? 'success' : 'warning'}>
              {workingPeriod.code} · {workingPeriod.status}
            </Badge>
          ) : (
            <Badge variant="success">Active</Badge>
          )
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-white px-3 text-xs font-semibold text-text-secondary hover:bg-surface-subtle"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Dashboard
            </Link>
            <Button asChild>
              <Link href="/students/registry">Student registry</Link>
            </Button>
          </div>
        }
      />

      <RolloverAlertBanner summary={rolloverAlert} />

      {!periodData.isInitialized && workingPeriod && workingPeriod.status !== 'archived' ? (
        <InitializePeriodCard
          targetPeriodId={workingPeriod.id}
          targetPeriodCode={workingPeriod.code}
          targetPeriodName={workingPeriod.name}
          sourcePeriodId={livePeriod?.id ?? null}
          sourcePeriodCode={livePeriod?.code ?? null}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 sm:gap-3">
        <MetricCard label="In Class" value={String(summary.inClass)} description="Current" icon={CheckCircle2} />
        <MetricCard label="On Attachment" value={String(summary.onAttachment)} description="Active phase" icon={Paperclip} />
        <MetricCard label="Deferred" value={String(summary.deferred)} description="Expected back" icon={History} />
        <MetricCard label="Dropped out" value={String(summary.droppedOut)} description="Follow-up" icon={AlertTriangle} />
        <MetricCard
          label="Completed"
          value={String(summary.completed)}
          description={
            (summary.dueForGraduation ?? 0) > 0
              ? `${summary.dueForGraduation} due for graduation`
              : 'Completed course'
          }
          icon={GraduationCap}
        />
        <MetricCard label="Graduated" value={String(summary.graduated)} description="Historical" icon={GraduationCap} />
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 sm:gap-3">
        <Card className="flex items-center justify-between gap-3 p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 sm:size-9 items-center justify-center rounded-lg bg-primary text-white"><UsersRound className="size-4" /></span>
            <div><p className="text-xs sm:text-sm font-bold text-text-primary">Student registry</p><p className="text-[11px] sm:text-xs text-text-muted">{summary.total} records</p></div>
          </div>
          <Link href="/students/registry" className="text-xs font-semibold text-primary hover:underline">Open</Link>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 sm:size-9 items-center justify-center rounded-lg bg-institutional-yellow text-institutional-yellow-ink"><RefreshCw className="size-4" /></span>
            <div><p className="text-xs sm:text-sm font-bold text-text-primary">Update statuses</p><p className="text-[11px] sm:text-xs text-text-muted">Cohort filter &amp; bulk update</p></div>
          </div>
          <Link href="/students/status" className="text-xs font-semibold text-primary hover:underline">Open</Link>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 sm:size-9 items-center justify-center rounded-lg bg-institutional-yellow text-institutional-yellow-ink"><CalendarCheck2 className="size-4" /></span>
            <div><p className="text-xs sm:text-sm font-bold text-text-primary">Rollover review</p><p className="text-[11px] sm:text-xs text-text-muted">Confirm end-of-term status</p></div>
          </div>
          <Link href="/students/rollover" className="text-xs font-semibold text-primary hover:underline">Open</Link>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 sm:size-9 items-center justify-center rounded-lg bg-institutional-yellow text-institutional-yellow-ink"><BookOpenCheck className="size-4" /></span>
            <div><p className="text-xs sm:text-sm font-bold text-text-primary">Unit registration</p><p className="text-[11px] sm:text-xs text-text-muted">Roster &amp; verification</p></div>
          </div>
          <Link href="/students/unit-registration" className="text-xs font-semibold text-primary hover:underline">Open</Link>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 sm:size-9 items-center justify-center rounded-lg bg-institutional-yellow text-institutional-yellow-ink"><FileUp className="size-4" /></span>
            <div><p className="text-xs sm:text-sm font-bold text-text-primary">Student onboarding</p><p className="text-[11px] sm:text-xs text-text-muted">Excel import</p></div>
          </div>
          <Link href="/students/registry/import" className="text-xs font-semibold text-primary hover:underline">Open</Link>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 sm:size-9 items-center justify-center rounded-lg bg-primary text-white"><SlidersHorizontal className="size-4" /></span>
            <div><p className="text-xs sm:text-sm font-bold text-text-primary">Portal controls</p><p className="text-[11px] sm:text-xs text-text-muted">Show or hide items</p></div>
          </div>
          <Link href="/students/portal-controls" className="text-xs font-semibold text-primary hover:underline">Open</Link>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 sm:size-9 items-center justify-center rounded-lg bg-primary text-white"><Award className="size-4" /></span>
            <div><p className="text-xs sm:text-sm font-bold text-text-primary">KNEC progress &amp; bookings</p><p className="text-[11px] sm:text-xs text-text-muted">Series filter &amp; Excel export</p></div>
          </div>
          <Link href="/students/knec" className="text-xs font-semibold text-primary hover:underline">Open</Link>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-3 sm:p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 sm:size-9 items-center justify-center rounded-lg bg-primary text-white"><BarChart3 className="size-4" /></span>
            <div><p className="text-xs sm:text-sm font-bold text-text-primary">Student reports</p><p className="text-[11px] sm:text-xs text-text-muted">Census &amp; Excel</p></div>
          </div>
          <Link href="/students/reports" className="text-xs font-semibold text-primary hover:underline">Open</Link>
        </Card>
      </div>
    </div>
  );
}
