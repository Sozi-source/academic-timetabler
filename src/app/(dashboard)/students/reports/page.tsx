import { BarChart3, Download, GraduationCap, History, Paperclip, UserRoundCheck, UsersRound } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { MetricCard } from '@/components/ui/metric-card';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { InitializePeriodCard } from '@/features/students/initialize-period-card';
import { getPeriodStudentData } from '@/features/students/period-status-queries';
import type { getStudents } from '@/features/students/queries';
import {
  StudentCountTable,
  type StudentCountRow,
} from '@/features/students/student-count-table';

export const dynamic = 'force-dynamic';

function groupStudents(
  students: Awaited<ReturnType<typeof getStudents>>,
  getLabel: (student: Awaited<ReturnType<typeof getStudents>>[number]) => string,
): StudentCountRow[] {
  const grouped = new Map<string, StudentCountRow>();

  for (const student of students) {
    const label = getLabel(student) || 'Unassigned';
    const row = grouped.get(label) ?? {
      label,
      total: 0,
      active: 0,
      deferred: 0,
      attachment: 0,
      completed: 0,
      graduated: 0,
    };

    row.total += 1;
    if (student.lifecycle_status === 'active') row.active += 1;
    if (student.lifecycle_status === 'deferred') row.deferred += 1;
    if (student.lifecycle_status === 'completed') row.completed += 1;
    if (student.lifecycle_status === 'graduated') row.graduated += 1;
    if (student.lifecycle_status === 'active' && student.academic_phase === 'attachment') row.attachment += 1;
    grouped.set(label, row);
  }

  return [...grouped.values()].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
}

export default async function StudentReportsPage() {
  await requireHodAccess();
  const workingContext = await getWorkingAcademicPeriodContext();
  const workingPeriod = workingContext.workingPeriod;
  const livePeriod = workingContext.livePeriod;

  const periodData = await getPeriodStudentData(
    workingPeriod?.id ?? null,
    workingPeriod?.status ?? null,
  );
  const { summary, students } = periodData;
  const byProgramme = groupStudents(students, (student) => student.programme?.code ?? 'Unassigned');
  const byCohort = groupStudents(students, (student) => student.current_cohort?.name ?? student.admission_cohort?.name ?? 'Unassigned');

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Student Lifecycle"
        title="Student reports"
        icon={BarChart3}
        context={
          <div className="flex flex-wrap items-center gap-1.5">
            {workingPeriod ? (
              <Badge variant={workingPeriod.status === 'active' ? 'success' : 'warning'}>
                {workingPeriod.code} · {workingPeriod.status}
              </Badge>
            ) : null}
            <Badge variant="neutral">{summary.total} students</Badge>
          </div>
        }
        actions={
          <Link
            href="/api/students/reports/export"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <Download className="size-3.5" />
            Export Excel
          </Link>
        }
      />

      {!periodData.isInitialized && workingPeriod && workingPeriod.status !== 'archived' ? (
        <InitializePeriodCard
          targetPeriodId={workingPeriod.id}
          targetPeriodCode={workingPeriod.code}
          targetPeriodName={workingPeriod.name}
          sourcePeriodId={livePeriod?.id ?? null}
          sourcePeriodCode={livePeriod?.code ?? null}
        />
      ) : null}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="In Class" value={String(summary.inClass)} description="Current students" icon={UserRoundCheck} />
        <MetricCard label="On Attachment" value={String(summary.onAttachment)} description="Active phase" icon={Paperclip} />
        <MetricCard label="Deferred" value={String(summary.deferred)} description="Expected to resume" icon={History} />
        <MetricCard label="Dropped out" value={String(summary.droppedOut)} description="Follow-up" icon={UsersRound} />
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

      <Card className="overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-bold text-text-primary">By programme</h2>
        </div>
        <StudentCountTable
          rows={byProgramme}
          firstColumnLabel="Programme"
          includeOutcomes
          exportFileName="students-by-programme"
        />
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-bold text-text-primary">Current cohort census</h2>
        </div>
        <StudentCountTable
          rows={byCohort}
          firstColumnLabel="Cohort"
          exportFileName="current-cohort-census"
        />
      </Card>
    </div>
  );
}
