import {
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  FileClock,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  formatTrainerNameAndNumber,
  formatUnitCodeAndName,
} from '@/lib/timetable/labels';
import { EmptyState } from '@/components/ui/empty-state';
import { MetricCard } from '@/components/ui/metric-card';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  PublishCurrentTimetableForm,
} from './publication-action-forms';
import type { TimetableVersion, TimetableVersionStatus } from './types';
import {
  getAutomaticTimetableVersionTitle,
  getNextTimetableVersionNumber,
} from './workflow';

const HISTORY_PREVIEW_COUNT = 4;

function statusBadge(status: TimetableVersionStatus) {
  const variant = status === 'published' || status === 'approved'
    ? 'success'
    : status === 'under_review'
      ? 'warning'
      : status === 'archived'
        ? 'neutral'
        : 'primary';
  return <Badge variant={variant}>{status.replace('_', ' ')}</Badge>;
}

function VersionSnapshot({ version }: { version: TimetableVersion }) {
  return (
    <details className="mt-3 border-t border-border-soft pt-3">
      <summary className="cursor-pointer text-xs font-semibold text-primary">View snapshot and audit history</summary>
      <div className="mt-3 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <TableContainer label="Timetable version snapshot">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Day &amp; time</TableHead>
                <TableHead>Cohort</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Trainer</TableHead>
                <TableHead>Room</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {version.snapshot.map((session) => (
                <TableRow key={session.id}>
                  <TableCell className="capitalize">
                    {session.day} · {session.startTime.slice(0, 5)}–{session.endTime.slice(0, 5)}
                  </TableCell>
                  <TableCell>{session.cohortName}</TableCell>
                  <TableCell title={session.unitCode}>
                    {formatUnitCodeAndName(session.unitCode, session.unitName)}
                  </TableCell>
                  <TableCell>
                    {session.trainerId ? (
                      formatTrainerNameAndNumber(session.trainerName, session.trainerStaffNumber)
                    ) : (
                      <Badge variant="warning">Unassigned</Badge>
                    )}
                  </TableCell>
                  <TableCell>{session.roomCode ?? 'No room assigned'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <div className="space-y-2">{version.events.map((event) => <div key={event.id} className="rounded-xl bg-surface-subtle p-3 text-xs"><p className="font-semibold capitalize text-text-primary">{event.eventType.replace('_', ' ')}</p><p className="mt-1 text-text-muted">{event.fromStatus ? `${event.fromStatus} → ` : ''}{event.toStatus} · {new Date(event.performedAt).toLocaleString()}</p>{event.note ? <p className="mt-1 text-text-secondary">{event.note}</p> : null}</div>)}</div>
      </div>
    </details>
  );
}

function HistoryRow({ version }: { version: TimetableVersion }) {
  return (
    <div className="px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {statusBadge(version.status)}
          <span className="text-xs font-semibold text-text-muted">V{version.versionNumber}</span>
          <span className="text-sm font-medium text-text-primary">{version.title}</span>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-xs text-text-muted">
          <span>{version.sessionCount} sessions</span>
          <span>{new Date(version.createdAt).toLocaleDateString()}</span>
        </div>
      </div>
      <VersionSnapshot version={version} />
    </div>
  );
}

export function TimetablePublicationWorkspace({
  academicPeriodId,
  academicPeriodName,
  canPublish,
  versions,
}: {
  academicPeriodId: string;
  academicPeriodName: string;
  canPublish: boolean;
  versions: TimetableVersion[];
}) {
  const published = versions.find((version) => version.status === 'published');
  const latest = versions[0];
  const history = versions.filter((version) => version.id !== published?.id);
  const visibleHistory = history.slice(0, HISTORY_PREVIEW_COUNT);
  const overflowHistory = history.slice(HISTORY_PREVIEW_COUNT);
  const nextVersionNumber = getNextTimetableVersionNumber(
    versions.map((version) => version.versionNumber),
  );
  const nextVersionTitle = getAutomaticTimetableVersionTitle(
    academicPeriodName,
    nextVersionNumber,
  );

  return <div className="space-y-6">
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard label="Versions" value={String(versions.length)} description="Saved snapshots" icon={FileClock}/>
      <MetricCard label="Next" value={`v${nextVersionNumber}`} description={nextVersionTitle} icon={Clock3}/>
      <MetricCard label="Live sessions" value={String(published?.sessionCount ?? 0)} description={published ? `v${published.versionNumber} published` : 'No live version'} icon={CalendarCheck2}/>
      <MetricCard label="Status" value={latest ? latest.status.replace('_', ' ') : '—'} description={published ? 'Published' : 'Draft only'} icon={CheckCircle2}/>
    </div>

    {canPublish ? (
      <PublishCurrentTimetableForm
        academicPeriodId={academicPeriodId}
        nextVersionTitle={nextVersionTitle}
      />
    ) : (
      <Card className="p-4 text-xs text-text-muted">
        This period is archived — no new versions can be published.
      </Card>
    )}

    {published ? (
      <section className="space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-[3px] rounded-full bg-primary/60" aria-hidden="true" />
          <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary/80">Live Timetable</h2>
        </div>
        <Card className="border-success-border bg-success-surface p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">{statusBadge(published.status)}<span className="text-[10px] font-bold uppercase tracking-wide text-text-muted">v{published.versionNumber}</span></div>
              <h3 className="mt-1.5 text-sm font-semibold text-text-primary">{published.title}</h3>
              {published.changeSummary ? (
                <p className="mt-1 text-xs text-text-secondary">{published.changeSummary}</p>
              ) : null}
              <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-text-muted">
                <span>{published.sessionCount} sessions</span>
                {published.conflictCount > 0 ? <span className="text-warning">{published.conflictCount} conflicts</span> : null}
                <span>{new Date(published.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
          <VersionSnapshot version={published} />
        </Card>
      </section>
    ) : null}

    <section className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="h-3.5 w-[3px] rounded-full bg-primary/60" aria-hidden="true" />
        <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary/80">Version History</h2>
      </div>
      {history.length === 0 ? (
        published ? null : (
          <EmptyState icon={FileClock} title="No versions yet" description="No timetable version has been created for this period." />
        )
      ) : (
        <div className="divide-y divide-border-soft rounded-2xl border border-border bg-surface">
          {visibleHistory.map((version) => <HistoryRow key={version.id} version={version} />)}
          {overflowHistory.length > 0 ? (
            <details className="group">
              <summary className="cursor-pointer list-none px-3 py-2.5 text-center text-xs font-semibold text-primary hover:bg-surface-subtle">
                Show {overflowHistory.length} more version{overflowHistory.length === 1 ? '' : 's'}
              </summary>
              <div className="divide-y divide-border-soft border-t border-border-soft">
                {overflowHistory.map((version) => <HistoryRow key={version.id} version={version} />)}
              </div>
            </details>
          ) : null}
        </div>
      )}
    </section>
  </div>;
}
