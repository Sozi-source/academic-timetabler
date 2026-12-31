'use client';

import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import {
  getStatusBadgeVariant,
  getStudentStageLabel,
  getStudentStatusLabel,
} from './student-status-stage';
import type { StudentRow } from './types';

function formatProfileDate(value: string | null | undefined): string {
  if (!value) return '—';
  const datePart = value.includes('T') ? value.slice(0, 10) : value;
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

interface ProfileFieldProps {
  label: string;
  value: ReactNode;
  mono?: boolean;
}

function ProfileField({ label, value, mono = false }: ProfileFieldProps) {
  return (
    <div className="rounded-lg border border-border bg-surface-subtle/50 p-2.5">
      <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-text-muted">
        {label}
      </p>
      <div
        className={`mt-0.5 break-words text-xs font-semibold text-text-primary ${
          mono ? 'font-mono' : ''
        }`}
      >
        {value}
      </div>
    </div>
  );
}

export function StudentProfileDetails({
  student,
  notes,
  showAcademicOverview = false,
}: {
  student: StudentRow;
  notes?: string | null;
  showAcademicOverview?: boolean;
}) {
  const programmeLabel = student.programme
    ? `${student.programme.code}${student.programme.name ? ` · ${student.programme.name}` : ''}`
    : '—';
  const stageLabel = getStudentStageLabel(student);
  const verificationLabel = student.details_verified_at
    ? `Verified ${formatProfileDate(student.details_verified_at)}`
    : 'Pending student verification';

  return (
    <div className="space-y-3.5">
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
          Contact &amp; Identification
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <ProfileField
            label="Phone number"
            mono
            value={
              student.phone_number ? (
                <a
                  href={`tel:${student.phone_number}`}
                  className="inline-flex items-center gap-1.5 text-primary hover:underline"
                >
                  <Phone className="size-3 shrink-0" aria-hidden="true" />
                  <span>{student.phone_number}</span>
                </a>
              ) : (
                <span className="font-sans font-normal text-text-muted">
                  Not provided
                </span>
              )
            }
          />
          <ProfileField
            label="Email address"
            value={
              student.email ? (
                <a
                  href={`mailto:${student.email}`}
                  className="inline-flex items-center gap-1.5 text-primary hover:underline"
                >
                  <Mail className="size-3 shrink-0" aria-hidden="true" />
                  <span className="break-all">{student.email}</span>
                </a>
              ) : (
                <span className="font-normal text-text-muted">
                  Not provided
                </span>
              )
            }
          />
          <ProfileField
            label="National ID"
            mono
            value={
              student.national_id_number || (
                <span className="font-sans font-normal text-text-muted">
                  Not provided
                </span>
              )
            }
          />
          <ProfileField
            label="KCSE index number"
            mono
            value={
              student.kcse_index_number || (
                <span className="font-sans font-normal text-text-muted">
                  Not provided
                </span>
              )
            }
          />
          <ProfileField
            label="KNEC index number"
            mono
            value={
              student.knec_index_number || (
                <span className="font-sans font-normal text-text-muted">
                  Not provided
                </span>
              )
            }
          />
          <ProfileField
            label="Birth cert. entry no."
            mono
            value={
              student.birth_certificate_entry_number || (
                <span className="font-sans font-normal text-text-muted">
                  Not provided
                </span>
              )
            }
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
          Academic &amp; Enrolment Details
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {showAcademicOverview ? (
            <>
              <ProfileField
                label="Admission number"
                mono
                value={student.admission_number}
              />
              <ProfileField
                label="Current cohort"
                value={
                  student.current_cohort?.name ??
                  student.admission_cohort?.name ??
                  '—'
                }
              />
              <ProfileField
                label="Admission cohort"
                value={student.admission_cohort?.name ?? '—'}
              />
            </>
          ) : null}
          <ProfileField label="Programme" value={programmeLabel} />
          <ProfileField label="Current stage" value={stageLabel} />
          <ProfileField
            label="Biodata verification"
            value={
              <Badge
                variant={student.details_verified_at ? 'success' : 'warning'}
                className="mt-0.5 text-[10px]"
              >
                {student.details_verified_at ? (
                  <CheckCircle2 className="mr-1 size-3" aria-hidden="true" />
                ) : (
                  <Clock className="mr-1 size-3" aria-hidden="true" />
                )}
                {verificationLabel}
              </Badge>
            }
          />
          <ProfileField
            label="Admission date"
            value={formatProfileDate(student.admission_date)}
          />
          <ProfileField
            label="Projected completion"
            value={formatProfileDate(student.projected_completion_date)}
          />
          {student.completion_date ? (
            <ProfileField
              label="Completion date"
              value={formatProfileDate(student.completion_date)}
            />
          ) : null}
          {student.graduation_date ? (
            <ProfileField
              label="Graduation date"
              value={formatProfileDate(student.graduation_date)}
            />
          ) : null}
        </div>
      </div>

      {notes ? (
        <div className="rounded-lg border border-border bg-surface-subtle/50 p-2.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-text-muted">
            Notes
          </p>
          <p className="mt-0.5 whitespace-pre-wrap text-xs text-text-secondary">
            {notes}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function StudentProfileQuickDialog({
  student,
  open,
  onClose,
}: {
  student: StudentRow | null;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <UserRound className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate text-base">
                {student?.full_name ?? 'Student profile'}
              </DialogTitle>
              <DialogDescription className="mt-0 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-mono font-semibold text-text-primary">
                  {student?.admission_number}
                </span>
                {student?.programme?.code ? (
                  <>
                    <span>·</span>
                    <span>{student.programme.code}</span>
                  </>
                ) : null}
                {student ? (
                  <Badge
                    variant={getStatusBadgeVariant(
                      student.lifecycle_status,
                      student.academic_phase,
                    )}
                    className="ml-1 text-[10px]"
                  >
                    {getStudentStatusLabel(
                      student.lifecycle_status,
                      student.academic_phase,
                    )}
                  </Badge>
                ) : null}
                {student?.reporting_status === 'reported' ? (
                  <Badge variant="success" className="text-[10px]">
                    <ShieldCheck className="mr-1 size-3" aria-hidden="true" />
                    Reported
                  </Badge>
                ) : null}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody>
          {student ? (
            <StudentProfileDetails student={student} showAcademicOverview />
          ) : null}
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          {student ? (
            <Button asChild size="sm">
              <Link href={`/students/registry/${student.id}`}>
                <span>Open full record</span>
                <ChevronRight className="ml-1 size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
