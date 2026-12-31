'use client';

import {
  Check,
  CheckCircle2,
  ChevronDown,
  FileDown,
  LoaderCircle,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { startTransition, useMemo, useOptimistic, useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils/cn';
import {
  bulkUpdateStudentStatusAction,
  quickUpdateStudentStatusAction,
  type VirtualStudentStatus,
} from './actions';
import { getStudentStageLabel } from './student-status-stage';
import type { StudentRow } from './types';

// ─── Virtual status helpers ───────────────────────────────────────────────────

type VirtualStatus = VirtualStudentStatus;

interface StatusConfig {
  label: string;
  /** Tailwind colour classes for the pill when it is the active/selected state */
  pill: string;
  /** Small dot colour */
  dot: string;
  /** Hover tint for the dropdown item */
  itemHover: string;
}

const STATUS_CONFIG: Record<VirtualStatus, StatusConfig> = {
  in_class: {
    label: 'In Class',
    pill: 'bg-teal-600/10 text-teal-800 border-teal-600/25 hover:bg-teal-600/15',
    dot: 'bg-teal-600',
    itemHover: 'focus:bg-teal-50',
  },
  on_attachment: {
    label: 'On Attachment',
    pill: 'bg-blue-600/10 text-blue-800 border-blue-600/25 hover:bg-blue-600/15',
    dot: 'bg-blue-600',
    itemHover: 'focus:bg-blue-50',
  },
  deferred: {
    label: 'Deferred',
    pill: 'bg-amber-500/10 text-amber-800 border-amber-500/25 hover:bg-amber-500/15',
    dot: 'bg-amber-500',
    itemHover: 'focus:bg-amber-50',
  },
  suspended: {
    label: 'Suspended',
    pill: 'bg-orange-500/10 text-orange-800 border-orange-500/25 hover:bg-orange-500/15',
    dot: 'bg-orange-500',
    itemHover: 'focus:bg-orange-50',
  },
  dropped_out: {
    label: 'Dropped Out',
    pill: 'bg-rose-600/10 text-rose-800 border-rose-600/25 hover:bg-rose-600/15',
    dot: 'bg-rose-600',
    itemHover: 'focus:bg-rose-50',
  },
  completed: {
    label: 'Completed',
    pill: 'bg-purple-600/10 text-purple-800 border-purple-600/25 hover:bg-purple-600/15',
    dot: 'bg-purple-600',
    itemHover: 'focus:bg-purple-50',
  },
  graduated: {
    label: 'Graduated',
    pill: 'bg-slate-500/10 text-slate-700 border-slate-500/25 hover:bg-slate-500/15',
    dot: 'bg-slate-500',
    itemHover: 'focus:bg-slate-100',
  },
};

const STATUS_OPTIONS: VirtualStatus[] = [
  'in_class',
  'on_attachment',
  'deferred',
  'suspended',
  'dropped_out',
  'completed',
  'graduated',
];

const BULK_SECONDARY_STATUSES: VirtualStatus[] = [
  'deferred',
  'suspended',
  'dropped_out',
];

const STATUS_FILTER_TABS: { value: string; label: string }[] = [
  { value: '', label: 'All' },
  ...STATUS_OPTIONS.flatMap((v) =>
    v === 'completed'
      ? [
          { value: 'completed', label: 'Completed course' },
          { value: 'due_for_graduation', label: 'Due for graduation' },
        ]
      : [{ value: v, label: STATUS_CONFIG[v].label }],
  ),
];

interface CohortOption {
  id: string;
  name: string;
  code: string;
  isCompleted: boolean;
  count: number;
}

function getStudentCohort(student: StudentRow) {
  const cohort = Array.isArray(student.current_cohort)
    ? student.current_cohort[0]
    : student.current_cohort;
  return cohort ?? null;
}

function toVirtualStatus(
  lifecycle: string,
  phase: string | null | undefined,
): VirtualStatus {
  if (lifecycle === 'active' || lifecycle === 'admitted') {
    return phase === 'attachment' ? 'on_attachment' : 'in_class';
  }
  return lifecycle as VirtualStatus;
}

function matchesFilter(student: StudentRow, filter: string): boolean {
  if (!filter) return true;
  if (filter === 'due_for_graduation') {
    return (
      student.lifecycle_status === 'completed' &&
      student.graduation_eligibility === 'due_for_graduation'
    );
  }
  const v = toVirtualStatus(student.lifecycle_status, student.academic_phase);
  return v === filter;
}

function matchesCohort(student: StudentRow, cohortFilter: string): boolean {
  if (!cohortFilter) return true;
  const cohort = getStudentCohort(student);
  return cohort?.id === cohortFilter;
}

function matchesSearch(student: StudentRow, q: string): boolean {
  if (!q) return true;
  const lq = q.toLowerCase();
  const cohort = getStudentCohort(student);
  return (
    (student.full_name ?? '').toLowerCase().includes(lq) ||
    (student.admission_number ?? '').toLowerCase().includes(lq) ||
    (student.programme?.code ?? '').toLowerCase().includes(lq) ||
    (student.national_id_number ?? '').toLowerCase().includes(lq) ||
    (student.kcse_index_number ?? '').toLowerCase().includes(lq) ||
    (student.knec_index_number ?? '').toLowerCase().includes(lq) ||
    (student.phone_number ?? '').toLowerCase().includes(lq) ||
    (student.email ?? '').toLowerCase().includes(lq) ||
    (cohort?.name ?? '').toLowerCase().includes(lq) ||
    (cohort?.code ?? '').toLowerCase().includes(lq)
  );
}

// ─── Status Pill Trigger ──────────────────────────────────────────────────────

function StatusPill({
  status,
  saving,
  disabled,
  onSelect,
}: {
  status: VirtualStatus;
  saving: boolean;
  disabled?: boolean;
  onSelect: (v: VirtualStatus) => void;
}) {
  const cfg = STATUS_CONFIG[status];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={saving || disabled}
          aria-label={`Change status: currently ${cfg.label}`}
          className={cn(
            'inline-flex h-7 w-full max-w-[190px] items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-semibold transition cursor-pointer',
            'disabled:cursor-not-allowed disabled:opacity-60',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
            cfg.pill,
          )}
        >
          {saving ? (
            <LoaderCircle className="size-3 shrink-0 animate-spin" />
          ) : (
            <span className={cn('size-[7px] shrink-0 rounded-full', cfg.dot)} aria-hidden="true" />
          )}
          <span className="flex-1 truncate text-left">{cfg.label}</span>
          <ChevronDown className="size-3 shrink-0 opacity-60" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={5}
        className="min-w-[170px] p-1"
      >
        {STATUS_OPTIONS.map((v) => {
          const c = STATUS_CONFIG[v];
          const active = v === status;
          return (
            <DropdownMenuItem
              key={v}
              onSelect={() => onSelect(v)}
              className={cn(
                'flex min-h-8 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium transition',
                c.itemHover,
                active && 'font-semibold',
              )}
            >
              <span className={cn('size-[7px] shrink-0 rounded-full', c.dot)} aria-hidden="true" />
              <span className="flex-1">{c.label}</span>
              {active && <Check className="size-3.5 opacity-70" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Individual row ───────────────────────────────────────────────────────────

interface RowState {
  virtualStatus: VirtualStatus;
  saving: boolean;
  saved: boolean;
}

function InlineStatusRow({
  student,
  selected,
  onToggleSelect,
  academicPeriodId,
  readOnly,
}: {
  student: StudentRow;
  selected: boolean;
  onToggleSelect: (id: string) => void;
  academicPeriodId?: string | null;
  readOnly?: boolean;
}) {
  const initialVirtual = toVirtualStatus(student.lifecycle_status, student.academic_phase);

  const [state, setOptimistic] = useOptimistic<RowState, Partial<RowState>>(
    { virtualStatus: initialVirtual, saving: false, saved: false },
    (prev, patch) => ({ ...prev, ...patch }),
  );

  function save(nextVirtual: VirtualStatus) {
    if (readOnly || nextVirtual === state.virtualStatus) return;
    const previousVirtual = state.virtualStatus;
    startTransition(async () => {
      setOptimistic({ virtualStatus: nextVirtual, saving: true, saved: false });
      const result = await quickUpdateStudentStatusAction(
        student.id,
        nextVirtual,
        academicPeriodId ?? null,
      );
      if (result.success) {
        setOptimistic({ saving: false, saved: true });
        toast.success(`${student.full_name} — ${result.message}`);
        setTimeout(() => setOptimistic({ saved: false }), 2000);
      } else {
        setOptimistic({ virtualStatus: previousVirtual, saving: false, saved: false });
        toast.error(`${student.full_name} — ${result.message}`);
      }
    });
  }

  const stage = getStudentStageLabel(student);
  const cohort = getStudentCohort(student);
  const cohortCompleted = cohort?.status === 'completed';

  return (
    <div
      className={cn(
        'grid grid-cols-[28px_1fr_auto] items-center gap-2 border-b border-border/60 px-3 py-2 last:border-0 transition sm:grid-cols-[28px_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)_32px] sm:gap-3 sm:px-4 sm:py-0 sm:h-12',
        selected ? 'bg-primary/[0.04]' : 'hover:bg-surface-subtle/60',
      )}
    >
      {/* Row selection checkbox */}
      <div className="flex items-center justify-center">
        <Checkbox
          checked={selected}
          onCheckedChange={() => onToggleSelect(student.id)}
          aria-label={`Select ${student.full_name}`}
          className="size-4"
          disabled={readOnly}
        />
      </div>

      {/* Student identity */}
      <div className="min-w-0">
        <Link
          href={`/students/registry/${student.id}`}
          className="truncate text-xs font-semibold text-text-primary hover:text-primary transition-colors block leading-tight"
          title={student.full_name}
        >
          {student.full_name}
        </Link>
        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-text-muted">
          <span className="truncate">{cohort?.name ?? cohort?.code ?? 'No cohort'}</span>
          {cohortCompleted ? (
            <span className="inline-flex rounded bg-amber-500/15 px-1 py-0 text-[9.5px] font-semibold text-amber-800">
              Cohort ended
            </span>
          ) : null}
          {student.lifecycle_status === 'completed' ? (
            student.graduation_eligibility === 'due_for_graduation' ? (
              <span className="inline-flex rounded bg-emerald-600/15 px-1.5 py-0 text-[9.5px] font-semibold text-emerald-800">
                Due for graduation
              </span>
            ) : (student.knec_required_count ?? 0) > 0 ? (
              <span
                className="inline-flex rounded bg-slate-500/10 px-1.5 py-0 text-[9.5px] font-semibold text-text-muted"
                title={
                  student.knec_missing_modules?.length
                    ? `Missing: ${student.knec_missing_modules.join(', ')}`
                    : undefined
                }
              >
                {student.knec_completed_count ?? 0}/{student.knec_required_count} KNEC
              </span>
            ) : null
          ) : null}
          <span className="sm:hidden">·</span>
          <span className="font-mono text-text-secondary sm:hidden">{student.admission_number}</span>
          <span className="sm:hidden">·</span>
          <span className="font-semibold sm:hidden">{stage}</span>
        </p>
        {/* Mobile status pill */}
        <div className="mt-2 pb-1 sm:hidden">
          <StatusPill status={state.virtualStatus} saving={state.saving} disabled={readOnly} onSelect={save} />
        </div>
      </div>

      {/* Admission Number (desktop) */}
      <div className="hidden sm:block min-w-0">
        <Link
          href={`/students/registry/${student.id}`}
          className="font-mono text-xs font-medium text-text-secondary hover:text-primary transition-colors truncate block"
          title={student.admission_number}
        >
          {student.admission_number}
        </Link>
      </div>

      {/* Current Stage (desktop) */}
      <div className="hidden sm:flex items-center">
        <span className="inline-flex h-6 items-center rounded-full border border-border bg-surface-subtle px-2.5 text-[11px] font-semibold text-text-secondary">
          {stage}
        </span>
      </div>

      {/* Status pill (desktop) */}
      <div className="hidden sm:flex items-center">
        <StatusPill status={state.virtualStatus} saving={state.saving} disabled={readOnly} onSelect={save} />
      </div>

      {/* Save indicator */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center">
        {state.saved ? (
          <CheckCircle2 className="size-3.5 text-success" />
        ) : null}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

interface InlineStatusUpdaterProps {
  students: StudentRow[];
  academicPeriodId?: string | null;
  periodCode?: string | null;
  periodStatus?: string | null;
  readOnly?: boolean;
}

export function InlineStatusUpdater({
  students,
  academicPeriodId = null,
  periodCode = null,
  readOnly = false,
}: InlineStatusUpdaterProps) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [cohortFilter, setCohortFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [pendingBulkStatus, setPendingBulkStatus] = useState<VirtualStatus | null>(null);
  const [bulkNote, setBulkNote] = useState('');
  const [isBulkSaving, startBulkTransition] = useTransition();

  const cohortOptions = useMemo<CohortOption[]>(() => {
    const map = new Map<string, CohortOption>();
    for (const s of students) {
      const cohort = getStudentCohort(s);
      if (!cohort?.id) continue;
      const existing = map.get(cohort.id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(cohort.id, {
          id: cohort.id,
          name: cohort.name ?? cohort.code,
          code: cohort.code,
          isCompleted: cohort.status === 'completed',
          count: 1,
        });
      }
    }
    return [...map.values()].sort(
      (a, b) =>
        Number(b.isCompleted) - Number(a.isCompleted) ||
        a.name.localeCompare(b.name),
    );
  }, [students]);

  const cohortScoped = useMemo(
    () => students.filter((s) => matchesCohort(s, cohortFilter)),
    [students, cohortFilter],
  );

  const filtered = useMemo(
    () =>
      cohortScoped.filter(
        (s) => matchesFilter(s, statusFilter) && matchesSearch(s, search),
      ),
    [cohortScoped, statusFilter, search],
  );

  const counts = useMemo(() => {
    const map: Record<string, number> = { '': cohortScoped.length, due_for_graduation: 0 };
    for (const s of cohortScoped) {
      const v = toVirtualStatus(s.lifecycle_status, s.academic_phase);
      map[v] = (map[v] ?? 0) + 1;
      if (
        s.lifecycle_status === 'completed' &&
        s.graduation_eligibility === 'due_for_graduation'
      ) {
        map.due_for_graduation += 1;
      }
    }
    return map;
  }, [cohortScoped]);

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((s) => selectedIds.has(s.id));
  const someVisibleSelected =
    !allVisibleSelected && filtered.some((s) => selectedIds.has(s.id));

  function toggleRow(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const s of filtered) next.delete(s.id);
      } else {
        for (const s of filtered) next.add(s.id);
      }
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  function openBulkConfirm(status: VirtualStatus) {
    if (selectedIds.size === 0) return;
    setBulkNote('');
    setPendingBulkStatus(status);
  }

  function confirmBulkUpdate() {
    if (!pendingBulkStatus || selectedIds.size === 0) return;
    const ids = [...selectedIds];
    const target = pendingBulkStatus;
    const note = bulkNote.trim() || undefined;

    startBulkTransition(async () => {
      const result = await bulkUpdateStudentStatusAction({
        studentIds: ids,
        virtualStatus: target,
        note,
        academicPeriodId,
      });

      if (result.success) {
        toast.success(result.message);
        setPendingBulkStatus(null);
        setBulkNote('');
        setSelectedIds(new Set());
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  function buildExportUrl() {
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (cohortFilter) params.set('cohortId', cohortFilter);
    if (search) params.set('search', search);
    const qs = params.toString();
    return `/api/students/export${qs ? `?${qs}` : ''}`;
  }

  const pendingConfig = pendingBulkStatus ? STATUS_CONFIG[pendingBulkStatus] : null;

  return (
    <div className="space-y-3">
      {periodCode && readOnly ? (
        <div className="rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-xs text-text-secondary">
          {periodCode} · Read-only
        </div>
      ) : null}

      {/* Search + Cohort filter + Export row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, admission number, programme…"
            className="h-9 w-full rounded-lg border border-border bg-surface pl-8 pr-3 text-xs text-text-primary placeholder:text-text-muted outline-none ring-0 transition focus:border-primary focus:ring-1 focus:ring-primary/30"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={cohortFilter}
            onChange={(e) => {
              setCohortFilter(e.target.value);
              setSelectedIds(new Set());
            }}
            aria-label="Filter by cohort"
            className="h-9 min-w-[190px] flex-1 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-text-primary outline-none transition focus:border-primary focus:ring-1 focus:ring-primary/30 sm:flex-none"
          >
            <option value="">All cohorts ({students.length})</option>
            {cohortOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.isCompleted ? ' (Ended)' : ''} — {c.count}
              </option>
            ))}
          </select>

          <a
            href={buildExportUrl()}
            download
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text-secondary transition hover:bg-surface-subtle"
            title={
              statusFilter
                ? `Export ${STATUS_CONFIG[statusFilter as VirtualStatus]?.label} students to Excel`
                : 'Export filtered students to Excel'
            }
          >
            <FileDown className="size-3.5" />
            <span className="hidden sm:inline">Export</span>
          </a>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTER_TABS.map((tab) => {
          const count = counts[tab.value] ?? 0;
          const active = statusFilter === tab.value;
          const dot = tab.value
            ? STATUS_CONFIG[tab.value as VirtualStatus]?.dot
            : null;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[0.6875rem] font-semibold transition cursor-pointer',
                active
                  ? 'bg-primary text-white shadow-xs'
                  : 'border border-border bg-surface text-text-secondary hover:bg-surface-subtle',
              )}
            >
              {dot ? (
                <span
                  className={cn('size-[6px] rounded-full shrink-0', active ? 'bg-white' : dot)}
                  aria-hidden="true"
                />
              ) : null}
              {tab.label}
              <span
                className={cn(
                  'inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold',
                  active ? 'bg-white/20 text-white' : 'bg-surface-subtle text-text-muted',
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bulk action bar */}
      {selectedIds.size > 0 ? (
        <div className="sticky top-[calc(var(--header-height)+0.5rem)] z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-surface px-3.5 py-2.5 shadow-md">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-full bg-primary/10 px-2.5 text-xs font-bold text-primary">
              {selectedIds.size} selected
            </span>
            <button
              type="button"
              onClick={clearSelection}
              className="inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-text-primary cursor-pointer"
            >
              <X className="size-3.5" />
              Clear
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openBulkConfirm('completed')}
              disabled={isBulkSaving}
              className="h-8 text-xs border-purple-600/30 text-purple-800 hover:bg-purple-50"
            >
              Mark Completed
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openBulkConfirm('in_class')}
              disabled={isBulkSaving}
              className="h-8 text-xs border-teal-600/30 text-teal-800 hover:bg-teal-50"
            >
              Return to In Class
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openBulkConfirm('on_attachment')}
              disabled={isBulkSaving}
              className="h-8 text-xs border-blue-600/30 text-blue-800 hover:bg-blue-50"
            >
              Place on Attachment
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openBulkConfirm('graduated')}
              disabled={isBulkSaving}
              className="h-8 text-xs"
            >
              Mark Graduated
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isBulkSaving}
                  className="h-8 gap-1 text-xs"
                >
                  More
                  <ChevronDown className="size-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[170px] p-1">
                {BULK_SECONDARY_STATUSES.map((status) => {
                  const cfg = STATUS_CONFIG[status];
                  return (
                    <DropdownMenuItem
                      key={status}
                      onSelect={() => openBulkConfirm(status)}
                      className={cn(
                        'flex min-h-8 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-xs font-medium',
                        cfg.itemHover,
                      )}
                    >
                      <span className={cn('size-[7px] rounded-full', cfg.dot)} aria-hidden="true" />
                      <span>Mark {cfg.label}</span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      ) : null}

      {/* Column headers */}
      <div className="grid grid-cols-[28px_1fr_auto] items-center gap-2 rounded-lg border border-border bg-surface px-3 h-9 sm:grid-cols-[28px_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)_32px] sm:gap-3 sm:px-4">
        <div className="flex items-center justify-center">
          <Checkbox
            checked={allVisibleSelected ? true : someVisibleSelected ? 'indeterminate' : false}
            onCheckedChange={toggleAllVisible}
            aria-label="Select all visible students"
            className="size-4"
            disabled={readOnly || filtered.length === 0}
          />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
          Student
        </span>
        <span className="hidden text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted sm:block">
          Admission No.
        </span>
        <span className="hidden text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted sm:block">
          Stage
        </span>
        <span className="hidden text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted sm:block">
          Status
        </span>
        <span className="text-[10px] font-semibold text-text-muted sm:hidden">
          {filtered.length}
        </span>
        <span className="hidden sm:block w-8" />
      </div>

      {/* Student rows */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-2xs">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <UserRound className="size-8 text-text-muted/40" />
            <p className="text-xs font-semibold text-text-primary">No students match</p>
            <p className="text-[0.6875rem] text-text-muted">
              Try adjusting your cohort, search, or status filter.
            </p>
          </div>
        ) : (
          filtered.map((student) => (
            <InlineStatusRow
              key={student.id}
              student={student}
              selected={selectedIds.has(student.id)}
              onToggleSelect={toggleRow}
              academicPeriodId={academicPeriodId}
              readOnly={readOnly}
            />
          ))
        )}
      </div>

      <p className="text-[0.6875rem] text-text-muted">
        {filtered.length} / {students.length}
      </p>

      {/* Bulk confirmation dialog */}
      <Dialog
        open={Boolean(pendingBulkStatus)}
        onOpenChange={(open) => {
          if (!open && !isBulkSaving) setPendingBulkStatus(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Set {selectedIds.size} student{selectedIds.size === 1 ? '' : 's'} to{' '}
              {pendingConfig?.label}?
            </DialogTitle>
            <DialogDescription className="sr-only">
              Confirm bulk status update
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-2">
            <label
              htmlFor="bulk-status-note"
              className="block text-xs font-semibold text-text-primary"
            >
              Note <span className="font-normal text-text-muted">(optional)</span>
            </label>
            <Textarea
              id="bulk-status-note"
              value={bulkNote}
              onChange={(e) => setBulkNote(e.target.value)}
              placeholder="Optional note"
              rows={2}
              maxLength={2000}
              disabled={isBulkSaving}
            />
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingBulkStatus(null)}
              disabled={isBulkSaving}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={confirmBulkUpdate}
              disabled={isBulkSaving}
            >
              {isBulkSaving ? (
                <>
                  <LoaderCircle className="size-3.5 animate-spin" />
                  Updating…
                </>
              ) : (
                `Confirm ${pendingConfig?.label ?? 'Update'}`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
