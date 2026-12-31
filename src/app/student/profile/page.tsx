import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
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
  Button,
} from '@/components/ui/button';
import {
  Card,
} from '@/components/ui/card';
import {
  Input,
} from '@/components/ui/input';
import {
  verifyStudentProfile,
} from '@/features/student-portal/actions';
import { getStudentKnecPortalData } from '@/features/knec/queries';
import { StudentKnecProgressCard } from '@/features/knec/student-knec-progress-card';
import { isStudentPortalFeatureEnabled } from '@/features/student-portal/controls';
import {
  getMissingKnecBiodataFields,
  getMissingStudentProfileFields,
  shouldEnforceStudentProfileCompletion,
} from '@/features/student-portal/profile';
import {
  getStudentPortalIdentity,
  getStudentPortalProfileDetails,
} from '@/features/student-portal/queries';
import {
  getStudentPortalSession,
} from '@/features/student-portal/session';

export default async function StudentProfilePage({
  searchParams,
}: {
  searchParams:
    Promise<{
      saved?:
        string;
      error?:
        string;
      required?:
        string;
    }>;
}) {
  const session =
    await getStudentPortalSession();

  if (!session) {
    redirect(
      '/student/login',
    );
  }

  const [
    student,
    profile,
    parameters,
  ] =
    await Promise.all([
      getStudentPortalIdentity(
        session.studentId,
      ),
      getStudentPortalProfileDetails(
        session.studentId,
      ),
      searchParams,
    ]);

  if (
    !student ||
    !profile
  ) {
    redirect(
      '/student/login',
    );
  }

  if (!isStudentPortalFeatureEnabled(student.portalControls, 'profile')) {
    return (
      <StudentPortalShell student={student}>
        <StudentPortalFeatureHidden sectionName="Student Profile & Biodata" />
      </StudentPortalShell>
    );
  }

  const missingKnecFields = getMissingKnecBiodataFields(profile);
  const missingProfileFields = getMissingStudentProfileFields(profile);
  const mustCompleteProfile = shouldEnforceStudentProfileCompletion(
    profile,
    student.portalControls,
  );
  const showKnecSummary =
    !mustCompleteProfile && isStudentPortalFeatureEnabled(student.portalControls, 'knec_exams');
  const knecData = showKnecSummary
    ? await getStudentKnecPortalData(session.studentId).catch(() => null)
    : null;
  const fromRequired = mustCompleteProfile || parameters.required === '1';
  const errorMessage =
    parameters.error === 'save'
      ? 'Profile could not be saved. Review the entered details.'
      : parameters.error && parameters.error !== 'invalid'
        ? parameters.error
        : parameters.error === 'invalid'
          ? 'Please enter valid values for all required fields.'
          : null;

  return (
    <StudentPortalShell
      student={
        student
      }
      lockNavigation={mustCompleteProfile}
    >
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Header Banner */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-2xs">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary-soft text-primary font-bold">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">
                Student Record
              </p>
            </div>
            <h1 className="text-xl font-bold text-text-primary sm:text-2xl">
              Student Profile
            </h1>
            <p className="text-xs text-text-muted">
              {student.programmeName} · <span className="font-mono">{student.admissionNumber}</span>
            </p>
          </div>

          <Badge variant={profile.detailsVerifiedAt && missingProfileFields.length === 0 ? 'success' : 'warning'} className="px-3 py-1 text-xs font-semibold">
            {profile.detailsVerifiedAt && missingProfileFields.length === 0 ? 'Verified Record' : 'Action Required'}
          </Badge>
        </section>

        {mustCompleteProfile ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950 shadow-2xs"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-bold">Complete your profile to access the student portal</p>
              <p className="text-[11px] text-amber-900">
                {missingProfileFields.length > 0
                  ? `Fill in the missing required biodata (${missingProfileFields.join(', ')}) and save your details to continue.`
                  : 'Review and save your biodata details below to verify your record and unlock the portal.'}
              </p>
            </div>
          </div>
        ) : null}

        {parameters.saved ===
        '1' ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success-border bg-success-surface px-3 py-2.5 text-[11px] text-success">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2
                className="size-3.5"
                aria-hidden="true"
              />
              Profile updated.
            </span>
            <Link
              href="/student"
              className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
            >
              <span>Continue to Dashboard</span>
              <ArrowRight className="size-3" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {errorMessage ? (
          <div className="rounded-lg border border-danger-border bg-danger-surface px-3 py-2.5 text-[11px] text-danger">
            {errorMessage}
          </div>
        ) : null}

        {!mustCompleteProfile && missingKnecFields.length > 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-900">
            <strong>Required for KNEC Module I:</strong> {missingKnecFields.join(', ')}.
          </div>
        ) : null}

        <Card className="p-5">
          <div className="mb-4 flex items-start gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-institutional-yellow text-institutional-yellow-ink">
              <ShieldCheck
                className="size-4"
                aria-hidden="true"
              />
            </span>

            <div>
              <h2 className="text-sm font-bold text-text-primary">
                Confirm your details
              </h2>

            </div>
          </div>

          {profile.detailsVerifiedAt && missingProfileFields.length === 0 ? (
            <div className="mb-4 flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-[11px] text-text-secondary">
              <CheckCircle2
                className="size-4 text-success"
                aria-hidden="true"
              />
              Details verified previously.
            </div>
          ) : null}

          <form
            action={
              verifyStudentProfile
            }
            className="grid gap-3 md:grid-cols-2"
          >
            <input type="hidden" name="fromRequired" value={fromRequired ? '1' : '0'} />
            <label className="text-xs font-semibold text-text-primary">
              Admission number
              <Input
                value={
                  profile.admissionNumber
                }
                disabled
                className="mt-1 h-9"
              />
            </label>

            <label className="text-xs font-semibold text-text-primary">
              Full name
              <Input
                name="fullName"
                defaultValue={
                  profile.fullName
                }
                required
                className="mt-1 h-9"
              />
            </label>

            <label className="text-xs font-semibold text-text-primary">
              KCSE index number <span className="text-rose-600" aria-hidden="true">*</span>
              <Input
                name="kcseIndexNumber"
                defaultValue={profile.kcseIndexNumber ?? ''}
                placeholder="12345678/001"
                required
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="mt-1 h-9"
              />
            </label>

            <label className="text-xs font-semibold text-text-primary">
              National ID number <span className="text-rose-600" aria-hidden="true">*</span>
              <Input
                name="nationalIdNumber"
                defaultValue={profile.nationalIdNumber ?? ''}
                inputMode="numeric"
                required
                autoCorrect="off"
                spellCheck={false}
                className="mt-1 h-9"
              />
            </label>

            <label className="text-xs font-semibold text-text-primary">
              Phone number <span className="text-rose-600" aria-hidden="true">*</span>
              <Input
                name="phoneNumber"
                type="tel"
                defaultValue={profile.phoneNumber ?? ''}
                required
                className="mt-1 h-9"
              />
            </label>

            <label className="text-xs font-semibold text-text-primary">
              Birth certificate entry number <span className="text-rose-600" aria-hidden="true">*</span>
              <Input
                name="birthCertificateEntryNumber"
                defaultValue={profile.birthCertificateEntryNumber ?? ''}
                placeholder="e.g. 0945123456"
                required
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="mt-1 h-9"
              />
            </label>

            <label className="text-xs font-semibold text-text-primary md:col-span-2">
              Email
              <Input
                name="email"
                type="email"
                defaultValue={profile.email ?? ''}
                className="mt-1 h-9"
              />
            </label>

            <div className="space-y-2 rounded-lg border border-border-soft bg-surface-subtle/60 px-3 py-2.5 md:col-span-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                Data Privacy &amp; Academic Use Notice
              </p>
              <p className="text-[10.5px] leading-relaxed text-text-muted">
                Your personal and identification details (Full Name, KCSE Index Number, National ID
                Number, Birth Certificate Entry Number, Phone Number, and Email) are collected
                strictly for official academic and institutional purposes—specifically{' '}
                <span className="font-medium text-text-secondary">KNEC examination registration</span>,{' '}
                <span className="font-medium text-text-secondary">KNDI student indexing</span>, and{' '}
                <span className="font-medium text-text-secondary">
                  academic or administrative follow-up
                </span>
                . Records are handled confidentially by authorised department staff and are not
                shared outside statutory academic and regulatory bodies (KNEC and KNDI).
              </p>
              <label className="flex cursor-pointer items-start gap-2 pt-0.5 text-[10.5px] leading-snug text-text-secondary select-none">
                <input
                  type="checkbox"
                  name="privacyConsent"
                  value="on"
                  required
                  className="mt-0.5 size-3.5 shrink-0 rounded border-border accent-primary"
                />
                <span>
                  I confirm that the details provided are accurate and consent to their use solely
                  for academic administration, KNEC registration, KNDI indexing, and official
                  follow-up. <span className="text-rose-600" aria-hidden="true">*</span>
                </span>
              </label>
            </div>

            <div className="flex justify-end border-t border-border pt-3 md:col-span-2">
              <Button
                type="submit"
              >
                Save details
              </Button>
            </div>
          </form>
        </Card>

        {knecData ? (
          <StudentKnecProgressCard
            summary={knecData.summary}
            actionHref="/student/knec"
            actionLabel="Open KNEC Exams"
          />
        ) : null}
      </div>
    </StudentPortalShell>
  );
}
