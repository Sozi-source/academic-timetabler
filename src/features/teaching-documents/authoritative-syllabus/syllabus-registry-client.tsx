'use client';

import { useMemo, useState, useTransition } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Link2,
  LoaderCircle,
  Search,
  Unlink,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  assignUnitSyllabusLinkAction,
  getSyllabusUnitDetailAction,
  unlinkUnitSyllabusAction,
  type SyllabusUnitDetailDTO,
} from './actions';
import type { AuthoritativeUnitLinkRow, SyllabusSourceStatus } from './types';

type FilterTab = 'all' | 'linked' | 'pending' | 'flagged' | 'non_teaching';

interface SyllabusOption {
  id: string;
  syllabusCode: string;
  title: string;
  moduleNumber: number;
  sourceStatus: SyllabusSourceStatus;
}

interface SyllabusRegistryClientProps {
  rows: AuthoritativeUnitLinkRow[];
  syllabusUnits: SyllabusOption[];
}

function sourceStatusBadge(
  status: SyllabusSourceStatus,
  missingPages: number[],
  ocrPages: number[],
) {
  if (status === 'non_teaching') {
    return (
      <Badge variant="neutral" className="gap-1 whitespace-nowrap">
        Non-teaching
      </Badge>
    );
  }
  if (status === 'pending_syllabus_source') {
    return (
      <Badge variant="warning" className="gap-1 whitespace-nowrap">
        <Clock className="size-3" />
        Pending source
      </Badge>
    );
  }
  if (status === 'incomplete_source') {
    return (
      <Badge variant="warning" className="gap-1 whitespace-nowrap">
        <AlertTriangle className="size-3" />
        Missing p.{missingPages.join(', ')}
      </Badge>
    );
  }
  if (status === 'ocr_verify_required' || ocrPages.length > 0) {
    return (
      <Badge variant="info" className="gap-1 whitespace-nowrap">
        <AlertTriangle className="size-3" />
        OCR verify
      </Badge>
    );
  }
  return (
    <Badge variant="success" className="gap-1 whitespace-nowrap">
      <CheckCircle2 className="size-3" />
      Complete
    </Badge>
  );
}

export function SyllabusRegistryClient({
  rows,
  syllabusUnits,
}: SyllabusRegistryClientProps) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<FilterTab>('all');

  // View Syllabus detail dialog state
  const [viewOpen, setViewOpen] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState<string | null>(null);
  const [viewDetail, setViewDetail] = useState<SyllabusUnitDetailDTO | null>(null);
  const [viewRowTitle, setViewRowTitle] = useState('');

  // Link / Change dialog state
  const [linkRow, setLinkRow] = useState<AuthoritativeUnitLinkRow | null>(null);
  const [selectedSyllabusId, setSelectedSyllabusId] = useState('');
  const [sliceText, setSliceText] = useState('');
  const [linkNotes, setLinkNotes] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const counts = useMemo(() => {
    const linked = rows.filter((r) => Boolean(r.syllabusUnitId)).length;
    const pending = rows.filter((r) => r.sourceStatus === 'pending_syllabus_source').length;
    const flagged = rows.filter(
      (r) =>
        r.sourceStatus === 'incomplete_source' ||
        r.sourceStatus === 'ocr_verify_required',
    ).length;
    const nonTeaching = rows.filter((r) => r.sourceStatus === 'non_teaching').length;
    return { all: rows.length, linked, pending, flagged, nonTeaching };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (tab === 'linked' && !row.syllabusUnitId) return false;
      if (tab === 'pending' && row.sourceStatus !== 'pending_syllabus_source') return false;
      if (
        tab === 'flagged' &&
        row.sourceStatus !== 'incomplete_source' &&
        row.sourceStatus !== 'ocr_verify_required'
      ) {
        return false;
      }
      if (tab === 'non_teaching' && row.sourceStatus !== 'non_teaching') return false;

      if (!q) return true;
      return (
        row.unitCode.toLowerCase().includes(q) ||
        row.unitName.toLowerCase().includes(q) ||
        row.programmeCode.toLowerCase().includes(q) ||
        (row.equivalenceGroupName ?? '').toLowerCase().includes(q) ||
        (row.syllabusCode ?? '').toLowerCase().includes(q) ||
        (row.syllabusTitle ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, search, tab]);

  const openView = async (row: AuthoritativeUnitLinkRow) => {
    if (!row.syllabusUnitId) return;
    setViewRowTitle(`${row.unitCode} — ${row.unitName}`);
    setViewDetail(null);
    setViewError(null);
    setViewOpen(true);
    setViewLoading(true);
    try {
      const res = await getSyllabusUnitDetailAction(
        row.syllabusUnitId,
        row.subModuleCodesSlice,
      );
      if (!res.ok && 'error' in res) {
        setViewError(res.error);
      } else if (res.ok && 'data' in res) {
        setViewDetail(res.data);
      }
    } catch (err) {
      setViewError(err instanceof Error ? err.message : 'Could not load syllabus details.');
    } finally {
      setViewLoading(false);
    }
  };

  const openLinkDialog = (row: AuthoritativeUnitLinkRow) => {
    setLinkRow(row);
    setSelectedSyllabusId(row.syllabusUnitId ?? '');
    setSliceText(row.subModuleCodesSlice ? row.subModuleCodesSlice.join(', ') : '');
    setLinkNotes('');
    setLinkError(null);
  };

  const handleSaveLink = () => {
    if (!linkRow) return;
    if (!selectedSyllabusId) {
      setLinkError('Please select a KNEC syllabus unit.');
      return;
    }
    setLinkError(null);
    startTransition(async () => {
      const res = await assignUnitSyllabusLinkAction({
        equivalenceGroupId: linkRow.equivalenceGroupId,
        unitId: linkRow.equivalenceGroupId ? null : linkRow.unitId,
        syllabusUnitId: selectedSyllabusId,
        subModuleCodesText: sliceText,
        notes: linkNotes,
      });
      if ('error' in res) {
        setLinkError(res.error);
        return;
      }
      setLinkRow(null);
    });
  };

  const handleUnlink = () => {
    if (!linkRow?.linkId) return;
    setLinkError(null);
    startTransition(async () => {
      const res = await unlinkUnitSyllabusAction(linkRow.linkId!);
      if ('error' in res) {
        setLinkError(res.error);
        return;
      }
      setLinkRow(null);
    });
  };

  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all', label: 'All units', count: counts.all },
    { id: 'linked', label: 'Linked', count: counts.linked },
    { id: 'pending', label: 'Pending source', count: counts.pending },
    { id: 'flagged', label: 'Source flags', count: counts.flagged },
    { id: 'non_teaching', label: 'Non-teaching', count: counts.nonTeaching },
  ];

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="space-y-3 border-b border-border px-4 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-text-primary">
                Unit ↔ Syllabus Linkage (Single Source of Truth)
              </h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Course Outlines, Schemes of Work, and Record of Work templates are derived directly
                from these regulator-approved syllabus links. Shared Certificate and Diploma units
                resolve through HOD-approved equivalence groups.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search unit, programme, or syllabus…"
                className="h-9 w-full rounded-lg border border-border bg-surface-subtle pl-8 pr-3 text-xs text-text-primary placeholder:text-text-muted focus:border-primary focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'border-primary bg-primary-subtle text-primary'
                      : 'border-border bg-white text-text-secondary hover:bg-surface-subtle'
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <TableContainer embedded label="Unit syllabus links">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Unit</TableHead>
                <TableHead>Programme</TableHead>
                <TableHead>Equivalence Group</TableHead>
                <TableHead>Linked KNEC Syllabus</TableHead>
                <TableHead>Source Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-xs text-text-muted">
                    No units match your current filter.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.map((row) => (
                  <TableRow key={row.unitId}>
                    <TableCell>
                      <div className="font-semibold text-text-primary">{row.unitCode}</div>
                      <div className="text-xs text-text-muted">{row.unitName}</div>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-text-secondary">
                      {row.programmeCode || '—'}
                    </TableCell>
                    <TableCell className="text-xs text-text-secondary">
                      {row.equivalenceGroupName ? (
                        <span className="inline-flex items-center gap-1">
                          <Link2 className="size-3 text-text-muted" />
                          {row.equivalenceGroupName}
                        </span>
                      ) : (
                        <span className="text-text-muted">Standalone</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {row.syllabusCode ? (
                        <div>
                          <span className="font-semibold text-text-primary">
                            {row.syllabusCode}
                          </span>{' '}
                          <span className="text-text-secondary">{row.syllabusTitle}</span>
                          {row.subModuleCodesSlice && row.subModuleCodesSlice.length > 0 ? (
                            <div className="mt-0.5 text-[11px] text-primary">
                              Slice: {row.subModuleCodesSlice[0]}–
                              {row.subModuleCodesSlice[row.subModuleCodesSlice.length - 1]} (
                              {row.subModuleCodesSlice.length} sub-modules)
                            </div>
                          ) : null}
                        </div>
                      ) : row.sourceStatus === 'non_teaching' ? (
                        <span className="text-text-muted">No curriculum required</span>
                      ) : (
                        <span className="text-text-muted">Not yet linked</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {sourceStatusBadge(row.sourceStatus, row.missingPages, row.ocrPages)}
                    </TableCell>
                    <TableCell className="text-right">
                      {row.sourceStatus === 'non_teaching' ? (
                        <span className="text-[11px] text-text-muted">—</span>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {row.syllabusUnitId ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 gap-1 px-2 text-[11px]"
                              onClick={() => openView(row)}
                            >
                              <Eye className="size-3" />
                              View
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1 px-2 text-[11px]"
                            onClick={() => openLinkDialog(row)}
                          >
                            <Link2 className="size-3" />
                            {row.syllabusUnitId ? 'Change' : 'Link'}
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </section>

      {/* Verbatim Syllabus Viewer Modal */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <BookOpen className="size-4 text-primary" />
              {viewDetail
                ? `${viewDetail.syllabusCode} — ${viewDetail.title}`
                : viewRowTitle}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Verbatim regulator-approved syllabus for {viewRowTitle}. Trainers consume this read-only.
            </DialogDescription>
          </DialogHeader>

          {viewLoading ? (
            <div className="flex items-center justify-center py-10 text-xs text-text-muted">
              <LoaderCircle className="mr-2 size-4 animate-spin" />
              Loading verbatim syllabus…
            </div>
          ) : viewError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              {viewError}
            </div>
          ) : viewDetail ? (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="info">Module {viewDetail.moduleNumber}</Badge>
                <Badge variant="neutral">
                  T: {viewDetail.theoryHours}h · P: {viewDetail.practicalHours}h · Total:{' '}
                  {viewDetail.nominalHours}h
                </Badge>
                {viewDetail.sourcePageStart && viewDetail.sourcePageEnd ? (
                  <Badge variant="neutral">
                    Pages {viewDetail.sourcePageStart}–{viewDetail.sourcePageEnd}
                  </Badge>
                ) : null}
                {viewDetail.subModuleSliceActive ? (
                  <Badge variant="primary">Filtered sub-module slice</Badge>
                ) : null}
                {sourceStatusBadge(
                  viewDetail.sourceStatus,
                  viewDetail.missingPages,
                  viewDetail.ocrPages,
                )}
              </div>

              {viewDetail.missingPages.length > 0 ? (
                <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-amber-900">
                  <strong>Missing source pages:</strong> {viewDetail.missingPages.join(', ')}
                </div>
              ) : null}

              {viewDetail.ocrPages.length > 0 ? (
                <div className="rounded-lg border border-sky-300 bg-sky-50 p-2.5 text-sky-900">
                  <strong>OCR-extracted pages (verify against physical copy):</strong>{' '}
                  {viewDetail.ocrPages.join(', ')}
                </div>
              ) : null}

              {viewDetail.description ? (
                <div>
                  <h4 className="font-semibold text-text-primary">Introduction</h4>
                  <p className="mt-1 leading-relaxed text-text-secondary">
                    {viewDetail.description}
                  </p>
                </div>
              ) : null}

              {viewDetail.generalObjectives.length > 0 ? (
                <div>
                  <h4 className="font-semibold text-text-primary">General Objectives</h4>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-text-secondary">
                    {viewDetail.generalObjectives.map((obj, idx) => (
                      <li key={idx}>{obj}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="space-y-2.5">
                <h4 className="font-semibold text-text-primary">
                  Sub-Module Units ({viewDetail.subModules.length})
                </h4>
                {viewDetail.subModules.map((sm) => (
                  <div
                    key={sm.id}
                    className="rounded-xl border border-border bg-surface-subtle p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-text-primary">
                        {sm.code} — {sm.title}
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-text-secondary border border-border">
                        T: {sm.theoryHours}h · P: {sm.practicalHours}h · Total: {sm.totalHours}h
                      </span>
                    </div>
                    {sm.competence ? (
                      <p className="text-text-secondary">
                        <strong>Competence:</strong> {sm.competence}
                      </p>
                    ) : null}
                    {sm.theoryObjectives.length > 0 ? (
                      <div>
                        <p className="font-semibold text-slate-700">Theory Objectives (T0)</p>
                        <ul className="list-disc pl-4 text-text-secondary">
                          {sm.theoryObjectives.map((o, i) => (
                            <li key={i}>{o}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {sm.practicalObjectives.length > 0 ? (
                      <div>
                        <p className="font-semibold text-slate-700">Practice Objectives (P0)</p>
                        <ul className="list-disc pl-4 text-text-secondary">
                          {sm.practicalObjectives.map((o, i) => (
                            <li key={i}>{o}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>

              {(viewDetail.suggestedResources.length > 0 ||
                viewDetail.suggestedActivities.length > 0 ||
                viewDetail.suggestedEvaluationMethods.length > 0) && (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-border p-2.5">
                    <p className="font-semibold text-text-primary">Resources</p>
                    <ul className="mt-1 list-disc pl-4 text-text-secondary">
                      {viewDetail.suggestedResources.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-border p-2.5">
                    <p className="font-semibold text-text-primary">Activities</p>
                    <ul className="mt-1 list-disc pl-4 text-text-secondary">
                      {viewDetail.suggestedActivities.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-border p-2.5">
                    <p className="font-semibold text-text-primary">Evaluation</p>
                    <ul className="mt-1 list-disc pl-4 text-text-secondary">
                      {viewDetail.suggestedEvaluationMethods.map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setViewOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Link / Change Syllabus Dialog */}
      <Dialog open={Boolean(linkRow)} onOpenChange={(open) => !open && setLinkRow(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">
              {linkRow?.syllabusUnitId ? 'Change Syllabus Link' : 'Link Syllabus Unit'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {linkRow?.equivalenceGroupName ? (
                <>
                  Applies to the entire <strong>{linkRow.equivalenceGroupName}</strong> equivalence
                  group (shared across Certificate &amp; Diploma units).
                </>
              ) : (
                <>
                  Applies directly to standalone unit <strong>{linkRow?.unitCode}</strong> (
                  {linkRow?.unitName}).
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-text-primary">
                KNEC Syllabus Unit
              </label>
              <select
                value={selectedSyllabusId}
                onChange={(e) => setSelectedSyllabusId(e.target.value)}
                className="h-9 w-full rounded-lg border border-border bg-white px-2.5 text-xs text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="">Select a syllabus unit…</option>
                {syllabusUnits.map((su) => (
                  <option key={su.id} value={su.id}>
                    [M{su.moduleNumber}] {su.syllabusCode} — {su.title}
                    {su.sourceStatus === 'incomplete_source' ? ' (missing pages)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-text-primary">
                Sub-module slice (optional)
              </label>
              <input
                type="text"
                value={sliceText}
                onChange={(e) => setSliceText(e.target.value)}
                placeholder="e.g. 8.1.01, 8.1.02, 8.1.03 (leave blank for full unit)"
                className="h-9 w-full rounded-lg border border-border bg-white px-2.5 text-xs text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-text-muted">
                Use only when a single KNEC unit splits across two course codes (e.g. Chemistry I vs
                Physics II inside 8.1.0).
              </p>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-text-primary">
                HOD note (optional)
              </label>
              <input
                type="text"
                value={linkNotes}
                onChange={(e) => setLinkNotes(e.target.value)}
                placeholder="Reason or source confirmation note"
                className="h-9 w-full rounded-lg border border-border bg-white px-2.5 text-xs text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
              />
            </div>

            {linkError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-red-800">
                {linkError}
              </div>
            ) : null}
          </div>

          <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <div>
              {linkRow?.linkId ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleUnlink}
                  disabled={isPending}
                  className="gap-1 text-danger hover:text-danger"
                >
                  <Unlink className="size-3.5" />
                  Unlink
                </Button>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLinkRow(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={handleSaveLink}
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <LoaderCircle className="mr-1.5 size-3.5 animate-spin" />
                    Saving…
                  </>
                ) : (
                  'Save Link'
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
