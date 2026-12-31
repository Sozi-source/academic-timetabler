'use client';

import {
  ArrowUpRight,
  Award,
  Bell,
  BookOpenCheck,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  KeyRound,
  LayoutGrid,
  ListChecks,
  LoaderCircle,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useState, useTransition } from 'react';

import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  DEFAULT_STUDENT_PORTAL_CONTROLS,
  STUDENT_PORTAL_CONTROL_CATALOG,
  buildAllEnabledControlsPreset,
  buildKnecFocusControlsPreset,
  type StudentPortalControlDefinition,
  type StudentPortalControlsMap,
  type StudentPortalFeatureKey,
} from '@/features/student-portal/controls';
import { saveStudentPortalControlsAction } from '@/features/student-portal/controls-actions';
import { cn } from '@/lib/utils/cn';

import type { PortalControlCentreData } from './queries';

const FEATURE_ICON_MAP: Record<StudentPortalFeatureKey, LucideIcon> = {
  knec_exams: Award,
  unit_registration: ClipboardCheck,
  my_units: BookOpenCheck,
  timetable: CalendarDays,
  class_attendance: CalendarCheck2,
  documents: FileText,
  profile: UserRound,
  require_profile_completion: UserCheck,
  profile_alert: ShieldCheck,
  attendance_notice: Bell,
  quick_services: LayoutGrid,
  registered_units_card: ListChecks,
};

function FeatureToggleRow({
  item,
  checked,
  idPrefix,
  onCheckedChange,
}: {
  item: StudentPortalControlDefinition;
  checked: boolean;
  idPrefix: string;
  onCheckedChange: (key: StudentPortalFeatureKey, nextValue: boolean) => void;
}) {
  const Icon = FEATURE_ICON_MAP[item.key];
  const controlId = `${idPrefix}-${item.key}`;

  return (
    <div
      className={cn(
        'flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 transition-colors',
        checked ? 'bg-surface' : 'bg-surface-subtle/60',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
            checked
              ? 'border-primary/20 bg-primary-soft text-primary-deep'
              : 'border-border-soft bg-surface-subtle text-text-subtle',
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>

        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
          <label
            htmlFor={controlId}
            className={cn(
              'cursor-pointer text-xs font-semibold sm:text-[13px]',
              checked ? 'text-text-primary' : 'text-text-muted',
            )}
          >
            {item.label}
          </label>
          {item.href ? (
            <span className="hidden rounded border border-border-soft bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-text-muted sm:inline-flex">
              {item.href}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <span
          className={cn(
            'hidden text-[11px] font-semibold tabular-nums sm:inline',
            checked ? 'text-success' : 'text-text-subtle',
          )}
        >
          {item.category === 'policy'
            ? checked
              ? 'Enforced'
              : 'Optional'
            : checked
              ? 'Visible'
              : 'Hidden'}
        </span>
        <Switch
          id={controlId}
          checked={checked}
          onCheckedChange={(next) => onCheckedChange(item.key, next)}
        />
      </div>
    </div>
  );
}

function ControlLinkRow({
  href,
  label,
  metric,
  icon: Icon,
  badgeVariant = 'neutral',
}: {
  href: string;
  label: string;
  metric: string;
  icon: LucideIcon;
  badgeVariant?: 'neutral' | 'success' | 'warning' | 'primary';
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-surface-subtle"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border-soft bg-surface-subtle text-primary-deep transition-colors group-hover:border-primary/25 group-hover:bg-primary-soft">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className="truncate text-xs font-semibold text-text-primary sm:text-[13px]">
          {label}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Badge variant={badgeVariant} size="compact">
          {metric}
        </Badge>
        <ArrowUpRight
          className="size-3.5 text-text-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

export function PortalControlCentre({ data }: { data: PortalControlCentreData }) {
  const router = useRouter();
  const idPrefix = useId();
  const { controlsState } = data;

  const [controls, setControls] = useState<StudentPortalControlsMap>(controlsState.controls);
  const [savedSnapshot, setSavedSnapshot] = useState<StudentPortalControlsMap>(
    controlsState.controls,
  );
  const [feedback, setFeedback] = useState<{
    status: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const navigationItems = useMemo(
    () => STUDENT_PORTAL_CONTROL_CATALOG.filter((item) => item.category === 'navigation'),
    [],
  );
  const dashboardItems = useMemo(
    () => STUDENT_PORTAL_CONTROL_CATALOG.filter((item) => item.category === 'dashboard'),
    [],
  );
  const policyItems = useMemo(
    () => STUDENT_PORTAL_CONTROL_CATALOG.filter((item) => item.category === 'policy'),
    [],
  );

  const enabledCount = useMemo(
    () => STUDENT_PORTAL_CONTROL_CATALOG.filter((item) => controls[item.key]).length,
    [controls],
  );

  const hasUnsavedChanges = useMemo(
    () =>
      STUDENT_PORTAL_CONTROL_CATALOG.some(
        (item) => controls[item.key] !== savedSnapshot[item.key],
      ),
    [controls, savedSnapshot],
  );

  function handleToggle(key: StudentPortalFeatureKey, nextValue: boolean) {
    setFeedback(null);
    setControls((prev) => ({
      ...prev,
      [key]: nextValue,
    }));
  }

  function applyPreset(next: StudentPortalControlsMap, label: string) {
    setControls(next);
    setFeedback({
      status: 'success',
      message: `Preset "${label}" staged. Save to publish.`,
    });
  }

  function handleSave() {
    setFeedback(null);
    startTransition(async () => {
      const result = await saveStudentPortalControlsAction(controls);
      setFeedback(result);
      if (result.status === 'success') {
        setSavedSnapshot(controls);
        router.refresh();
      }
    });
  }

  const navEnabled = navigationItems.filter((item) => controls[item.key]).length;
  const widgetEnabled = dashboardItems.filter((item) => controls[item.key]).length;
  const policyEnabled = policyItems.filter((item) => controls[item.key]).length;

  return (
    <div className="space-y-4">
      {!controlsState.tableAvailable ? (
        <Alert variant="warning" title="Database sync required">
          {controlsState.tableIssue === 'schema_cache'
            ? 'student_portal_feature_controls is missing API grants or PostgREST schema reload.'
            : 'Push migration 20261202001000_student_portal_visibility_controls.sql.'}
        </Alert>
      ) : null}

      {/* Compact Action & Preset Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="institutional">{data.departmentName}</Badge>
          <Badge variant="success">
            {enabledCount}/{STUDENT_PORTAL_CONTROL_CATALOG.length} active
          </Badge>
          {hasUnsavedChanges ? <Badge variant="warning">Unsaved</Badge> : null}

          <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Presets">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2.5 text-[11px]"
              onClick={() => applyPreset(buildKnecFocusControlsPreset(), 'KNEC Focus')}
            >
              <Sparkles className="size-3 text-primary" aria-hidden="true" />
              <span>KNEC Focus</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2.5 text-[11px]"
              onClick={() =>
                applyPreset({ ...DEFAULT_STUDENT_PORTAL_CONTROLS }, 'Standard Term')
              }
            >
              <ShieldCheck className="size-3 text-primary" aria-hidden="true" />
              <span>Standard</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2.5 text-[11px]"
              onClick={() => applyPreset(buildAllEnabledControlsPreset(), 'Show All')}
            >
              <CheckCircle2 className="size-3 text-primary" aria-hidden="true" />
              <span>All On</span>
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {hasUnsavedChanges ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => {
                setControls(savedSnapshot);
                setFeedback(null);
              }}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Discard</span>
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            disabled={isPending || !controlsState.tableAvailable}
            onClick={handleSave}
          >
            {isPending ? (
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-3.5" aria-hidden="true" />
            )}
            <span>{isPending ? 'Saving...' : 'Save Changes'}</span>
          </Button>
        </div>
      </div>

      {feedback ? (
        <Alert variant={feedback.status === 'success' ? 'success' : 'danger'}>
          {feedback.message}
        </Alert>
      ) : null}

      {/* Main Super Page Grid */}
      <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
        {/* Left: Student Portal Toggles */}
        <div className="space-y-4 lg:col-span-8">
          <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
            <div className="flex items-center justify-between border-b border-border bg-surface-subtle/60 px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Portal Pages
              </h2>
              <span className="text-[11px] font-semibold tabular-nums text-text-muted">
                {navEnabled}/{navigationItems.length}
              </span>
            </div>
            <div className="divide-y divide-border-soft">
              {navigationItems.map((item) => (
                <FeatureToggleRow
                  key={item.key}
                  item={item}
                  checked={controls[item.key]}
                  idPrefix={idPrefix}
                  onCheckedChange={handleToggle}
                />
              ))}
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
            <div className="flex items-center justify-between border-b border-border bg-surface-subtle/60 px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Dashboard Widgets
              </h2>
              <span className="text-[11px] font-semibold tabular-nums text-text-muted">
                {widgetEnabled}/{dashboardItems.length}
              </span>
            </div>
            <div className="divide-y divide-border-soft">
              {dashboardItems.map((item) => (
                <FeatureToggleRow
                  key={item.key}
                  item={item}
                  checked={controls[item.key]}
                  idPrefix={idPrefix}
                  onCheckedChange={handleToggle}
                />
              ))}
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
            <div className="flex items-center justify-between border-b border-border bg-surface-subtle/60 px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Access &amp; Verification Rules
              </h2>
              <span className="text-[11px] font-semibold tabular-nums text-text-muted">
                {policyEnabled}/{policyItems.length}
              </span>
            </div>
            <div className="divide-y divide-border-soft">
              {policyItems.map((item) => (
                <FeatureToggleRow
                  key={item.key}
                  item={item}
                  checked={controls[item.key]}
                  idPrefix={idPrefix}
                  onCheckedChange={handleToggle}
                />
              ))}
            </div>
          </section>
        </div>

        {/* Right: Access, Credentials & System Controls */}
        <div className="space-y-4 lg:col-span-4">
          <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
            <div className="flex items-center justify-between border-b border-border bg-surface-subtle/60 px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Portal Access
              </h2>
              <KeyRound className="size-3.5 text-text-muted" aria-hidden="true" />
            </div>
            <div className="divide-y divide-border-soft">
              <ControlLinkRow
                href="/students/access"
                label="Student PINs & Accounts"
                metric={
                  data.studentAccess
                    ? `${data.studentAccess.active}/${data.studentAccess.eligible} active`
                    : 'Manage'
                }
                icon={Users}
                badgeVariant={
                  data.studentAccess && data.studentAccess.locked > 0 ? 'warning' : 'success'
                }
              />
              <ControlLinkRow
                href="/trainers/access"
                label="Trainer Access & PINs"
                metric={
                  data.trainerAccess
                    ? `${data.trainerAccess.linked}/${data.trainerAccess.total} linked`
                    : 'Manage'
                }
                icon={KeyRound}
                badgeVariant="primary"
              />
              <ControlLinkRow
                href="/staff/register"
                label="Staff Onboarding"
                metric="Register"
                icon={UserPlus}
              />
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
            <div className="flex items-center justify-between border-b border-border bg-surface-subtle/60 px-4 py-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Workspace &amp; Term
              </h2>
              <SlidersHorizontal className="size-3.5 text-text-muted" aria-hidden="true" />
            </div>
            <div className="divide-y divide-border-soft">
              <ControlLinkRow
                href="/timetable/academic-periods"
                label="Academic Period"
                metric={data.activePeriod ? data.activePeriod.name : 'Configure'}
                icon={CalendarRange}
                badgeVariant={data.activePeriod?.status === 'active' ? 'success' : 'neutral'}
              />
              <ControlLinkRow
                href="/timetable/organization"
                label="Departments"
                metric={
                  data.workspaces
                    ? `${data.workspaces.active}/${data.workspaces.total} active`
                    : 'Manage'
                }
                icon={Building2}
              />
              <ControlLinkRow
                href="/timetable/constraints"
                label="Timetable Constraints"
                metric="Rules"
                icon={SlidersHorizontal}
              />
              <ControlLinkRow
                href="/operations"
                label="Operations & QA"
                metric="Open"
                icon={ShieldCheck}
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
