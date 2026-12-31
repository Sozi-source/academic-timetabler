'use client';

import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LayoutDashboard,
  LoaderCircle,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils/cn';

import {
  DEFAULT_STUDENT_PORTAL_CONTROLS,
  STUDENT_PORTAL_CONTROL_CATALOG,
  buildAllEnabledControlsPreset,
  buildKnecFocusControlsPreset,
  type StudentPortalControlDefinition,
  type StudentPortalControlsMap,
  type StudentPortalFeatureKey,
} from './controls';
import { saveStudentPortalControlsAction } from './controls-actions';

interface StudentPortalControlsManagerProps {
  departmentName: string;
  initialControls: StudentPortalControlsMap;
  lastUpdatedAt: string | null;
  tableAvailable: boolean;
}

function ControlCheckboxRow({
  item,
  checked,
  onToggle,
}: {
  item: StudentPortalControlDefinition;
  checked: boolean;
  onToggle: (key: StudentPortalFeatureKey) => void;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-3.5 transition-all select-none',
        checked
          ? 'border-border bg-white hover:border-primary/40 hover:bg-primary-subtle/15'
          : 'border-slate-200 bg-slate-50/80 hover:border-slate-300',
      )}
    >
      <div className="flex items-start gap-3 min-w-0">
        <span className="relative mt-0.5 flex size-5 shrink-0 items-center justify-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={() => onToggle(item.key)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={cn(
              'flex size-5 items-center justify-center rounded-md border transition-colors',
              checked
                ? 'border-primary bg-primary text-white shadow-2xs'
                : 'border-slate-300 bg-white text-transparent',
            )}
          >
            <Check className="size-3.5 stroke-[2.75]" />
          </span>
        </span>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn('text-xs font-bold', checked ? 'text-text-primary' : 'text-slate-600')}>
              {item.label}
            </span>
            {item.href ? (
              <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-text-muted border border-border">
                {item.href}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-text-muted">{item.description}</p>
        </div>
      </div>

      <Badge variant={checked ? 'success' : 'neutral'} data-badge-size="compact" className="shrink-0">
        {checked ? (
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3" aria-hidden="true" />
            {item.category === 'policy' ? 'Enforced' : 'Visible'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <EyeOff className="size-3" aria-hidden="true" />
            {item.category === 'policy' ? 'Optional' : 'Hidden'}
          </span>
        )}
      </Badge>
    </label>
  );
}

export function StudentPortalControlsManager({
  departmentName,
  initialControls,
  lastUpdatedAt,
  tableAvailable,
}: StudentPortalControlsManagerProps) {
  const router = useRouter();
  const [controls, setControls] = useState<StudentPortalControlsMap>(initialControls);
  const [savedSnapshot, setSavedSnapshot] = useState<StudentPortalControlsMap>(initialControls);
  const [feedback, setFeedback] = useState<{ status: 'success' | 'error'; message: string } | null>(null);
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
  const hiddenCount = STUDENT_PORTAL_CONTROL_CATALOG.length - enabledCount;

  const hasUnsavedChanges = useMemo(
    () =>
      STUDENT_PORTAL_CONTROL_CATALOG.some(
        (item) => controls[item.key] !== savedSnapshot[item.key],
      ),
    [controls, savedSnapshot],
  );

  function handleToggle(key: StudentPortalFeatureKey) {
    setFeedback(null);
    setControls((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function applyPreset(next: StudentPortalControlsMap, label: string) {
    setControls(next);
    setFeedback({
      status: 'success',
      message: `Applied "${label}" preset. Click Save Permissions to publish to students.`,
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

  return (
    <div className="space-y-5">
      {!tableAvailable ? (
        <Alert variant="warning" title="Database migration required">
          The <code>student_portal_feature_controls</code> table has not been applied to your
          Supabase database yet. Push migration{' '}
          <code>20261202001000_student_portal_visibility_controls.sql</code> before saving custom
          changes.
        </Alert>
      ) : null}

      {/* Summary & Presets Bar */}
      <Card className="p-4 sm:p-5 border-border shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="institutional">{departmentName}</Badge>
              <Badge variant="success">{enabledCount} Visible</Badge>
              <Badge variant="neutral">{hiddenCount} Hidden</Badge>
              {hasUnsavedChanges ? <Badge variant="warning">Unsaved changes</Badge> : null}
            </div>
            <p className="text-xs text-text-muted">
              Check items to show on the Student Portal or uncheck to hide both navigation links and
              direct page access.
              {lastUpdatedAt
                ? ` Last updated ${new Date(lastUpdatedAt).toLocaleString('en-KE')}.`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasUnsavedChanges || isPending}
              onClick={() => {
                setControls(savedSnapshot);
                setFeedback(null);
              }}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Discard</span>
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isPending || !tableAvailable}
              onClick={handleSave}
            >
              {isPending ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-3.5" aria-hidden="true" />
              )}
              <span>{isPending ? 'Saving...' : 'Save Permissions'}</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted mr-1">
            Quick Presets:
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyPreset(buildKnecFocusControlsPreset(), 'KNEC Registration Focus')}
          >
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            <span>KNEC Registration Focus</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              applyPreset({ ...DEFAULT_STUDENT_PORTAL_CONTROLS }, 'Standard Term (Hide Attendance)')
            }
          >
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            <span>Standard Term</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyPreset(buildAllEnabledControlsPreset(), 'Show All Items')}
          >
            <CheckCircle2 className="size-3.5 text-primary" aria-hidden="true" />
            <span>Show All</span>
          </Button>
        </div>
      </Card>

      {feedback ? (
        <Alert
          variant={feedback.status === 'success' ? 'success' : 'danger'}
          title={feedback.status === 'success' ? 'Portal Visibility Updated' : 'Unable to Save'}
        >
          {feedback.message}
        </Alert>
      ) : null}

      {/* Section 1: Navigation & Feature Pages */}
      <Card className="p-4 sm:p-5 border-border shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
              Student Portal Pages &amp; Navigation
            </h2>
          </div>
          <span className="text-[11px] text-text-muted">
            {navigationItems.filter((item) => controls[item.key]).length} of {navigationItems.length}{' '}
            enabled
          </span>
        </div>

        <div className="grid gap-2.5 md:grid-cols-2">
          {navigationItems.map((item) => (
            <ControlCheckboxRow
              key={item.key}
              item={item}
              checked={controls[item.key]}
              onToggle={handleToggle}
            />
          ))}
        </div>
      </Card>

      {/* Section 2: Dashboard Widgets & Banners */}
      <Card className="p-4 sm:p-5 border-border shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
              Student Dashboard Widgets &amp; Notices
            </h2>
          </div>
          <span className="text-[11px] text-text-muted">
            {dashboardItems.filter((item) => controls[item.key]).length} of {dashboardItems.length}{' '}
            enabled
          </span>
        </div>

        <div className="grid gap-2.5 md:grid-cols-2">
          {dashboardItems.map((item) => (
            <ControlCheckboxRow
              key={item.key}
              item={item}
              checked={controls[item.key]}
              onToggle={handleToggle}
            />
          ))}
        </div>
      </Card>

      {/* Section 3: Access & Verification Rules */}
      <Card className="p-4 sm:p-5 border-border shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-text-primary">
              Access &amp; Verification Rules
            </h2>
          </div>
          <span className="text-[11px] text-text-muted">
            {policyItems.filter((item) => controls[item.key]).length} of {policyItems.length}{' '}
            enabled
          </span>
        </div>

        <div className="grid gap-2.5 md:grid-cols-2">
          {policyItems.map((item) => (
            <ControlCheckboxRow
              key={item.key}
              item={item}
              checked={controls[item.key]}
              onToggle={handleToggle}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
