import {
  CalendarDays,
  Clock3,
  MapPin,
  UserRound,
} from 'lucide-react';
import {
  redirect,
} from 'next/navigation';

import { StudentPortalFeatureHidden } from '@/components/student/student-portal-feature-hidden';
import {
  StudentPortalShell,
} from '@/components/student/student-portal-shell';
import {
  Badge,
} from '@/components/ui/badge';
import {
  EmptyState,
} from '@/components/ui/empty-state';
import { isStudentPortalFeatureEnabled } from '@/features/student-portal/controls';
import {
  formatPortalClock,
} from '@/features/student-portal/domain';
import {
  getActiveStudentPortalPeriod,
  getStudentPortalIdentity,
  getStudentPortalTimetable,
} from '@/features/student-portal/queries';
import {
  getStudentPortalSession,
} from '@/features/student-portal/session';

function dayLabel(
  value:
    string,
) {
  return value
    .replaceAll(
      '_',
      ' ',
    )
    .replace(
      /\b\w/g,
      (
        character,
      ) =>
        character
          .toUpperCase(),
    );
}

function formatTrainerAbbreviation(fullName: string): string {
  if (!fullName || fullName === 'Unassigned trainer' || fullName === 'Unassigned') {
    return fullName;
  }
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  const firstName = parts[0];
  const lastName = parts[parts.length - 1];
  const initial = lastName.charAt(0).toUpperCase();
  return `${firstName} ${initial}.`;
}

export default async function StudentTimetablePage() {
  const session =
    await getStudentPortalSession();

  if (!session) {
    redirect(
      '/student/login',
    );
  }

  const [
    student,
    period,
    sessions,
  ] =
    await Promise.all([
      getStudentPortalIdentity(
        session.studentId,
      ),
      getActiveStudentPortalPeriod(),
      getStudentPortalTimetable(
        session.studentId,
      ),
    ]);

  if (!student) {
    redirect(
      '/student/login',
    );
  }

  if (!isStudentPortalFeatureEnabled(student.portalControls, 'timetable')) {
    return (
      <StudentPortalShell student={student}>
        <StudentPortalFeatureHidden sectionName="Class Timetable" />
      </StudentPortalShell>
    );
  }

  const grouped =
    new Map<
      string,
      typeof sessions
    >();

  for (
    const timetableSession of
      sessions
  ) {
    const current =
      grouped.get(
        timetableSession.dayName,
      ) ??
      [];

    current.push(
      timetableSession,
    );

    grouped.set(
      timetableSession.dayName,
      current,
    );
  }

  return (
    <StudentPortalShell
      student={
        student
      }
    >
      <div className="space-y-4">
        {/* Header Banner */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-2xs">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary font-bold">
                <CalendarDays className="size-4" aria-hidden="true" />
              </span>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">
                Class Schedule
              </p>
            </div>
            <h1 className="text-xl font-bold text-text-primary sm:text-2xl">
              My Timetable
            </h1>
            <p className="text-xs text-text-muted">
              {period?.name ?? 'No active academic period'} · {student.programmeName}
            </p>
          </div>

          <Badge
            variant={sessions.length > 0 ? 'success' : 'neutral'}
            className="px-3 py-1 font-mono text-xs"
          >
            {sessions.length} session{sessions.length === 1 ? '' : 's'}
          </Badge>
        </section>

        {sessions.length ===
        0 ? (
          <EmptyState
            icon={
              CalendarDays
            }
            title="No published timetable"
            description="Your published schedule will appear here."
          />
        ) : (
          [
            ...grouped.entries(),
          ].map(
            (
              [
                day,
                daySessions,
              ],
            ) => (
              <section
                key={
                  day
                }
                className="overflow-hidden rounded-xl border border-border bg-white shadow-sm"
              >
                <div className="border-b border-border bg-surface-subtle px-4 py-2.5">
                  <h2 className="text-xs font-bold text-text-primary">
                    {dayLabel(
                      day,
                    )}
                  </h2>
                </div>

                <div className="divide-y divide-border">
                  {daySessions.map(
                    (
                      item,
                    ) => (
                      <article
                        key={
                          item.id
                        }
                        className="grid gap-3 px-4 py-3.5 sm:grid-cols-[7.5rem_minmax(0,1fr)_minmax(8rem,.55fr)] sm:items-center"
                      >
                        <div>
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-text-secondary">
                            <Clock3
                              className="size-3"
                              aria-hidden="true"
                            />
                            {formatPortalClock(
                              item.startsAt,
                            )}
                          </p>

                          <p className="mt-0.5 pl-[18px] text-[10px] text-text-muted">
                            to{' '}
                            {formatPortalClock(
                              item.endsAt,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-sm font-bold text-text-primary">
                            {
                              item.unitName
                            }
                          </p>

                          <p className="mt-1 flex items-center gap-1.5 text-[10px] text-text-muted">
                            <UserRound
                              className="size-3"
                              aria-hidden="true"
                            />
                            {
                              formatTrainerAbbreviation(item.trainerName)
                            }
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="flex items-center gap-1.5 text-[11px] font-medium text-text-secondary sm:justify-end">
                            <MapPin
                              className="size-3"
                              aria-hidden="true"
                            />
                            {
                              item.roomLabel
                            }
                          </p>
                        </div>
                      </article>
                    ),
                  )}
                </div>
              </section>
            ),
          )
        )}
      </div>
    </StudentPortalShell>
  );
}
