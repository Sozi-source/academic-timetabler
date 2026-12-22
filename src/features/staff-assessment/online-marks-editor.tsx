'use client';

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Info,
  LoaderCircle,
  Lock,
  RotateCcw,
  Search,
  Send,
  Upload,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  useRouter,
} from 'next/navigation';

import {
  Badge,
} from '@/components/ui/badge';
import {
  Button,
} from '@/components/ui/button';
import { BulkUploadDialog } from '@/features/assessment/marks/bulk-upload-dialog';
import type { MatchedBulkStudentResult } from '@/features/assessment/marks/bulk-upload-parser';

import {
  calculateOnlineFinalTotal,
  calculateRatCatAverage,
  canEditOnlineMarks,
  formatUnfilledColumnsMessage,
  getUnfilledColumnsSummary,
  missingOnlineComponentCount,
  onlineMarkComponents,
  parseOnlineMarkInput,
  type OnlineMarkComponentKey,
  type OnlineMarkValues,
  type ParsedOnlineMarkInput,
} from './online-marks-domain';

interface StudentRow {
  studentId: string;
  cohortId: string | null;
  admissionNumber: string;
  fullName: string;
  cohortName?: string;
  attendanceStatus: 'expected' | 'absent';
  catAbsent: boolean;
  initialMarks: OnlineMarkValues;
}

interface ComponentSubmission {
  cohortId: string | null;
  component: string;
  submittedAt: string;
}

type InputValues = Record<
  string,
  Record<'assignment' | 'presentation' | 'rat' | 'cat' | 'exam', string>
>;

function toInput(value: number | null): string {
  return value === null ? '' : String(value);
}

export function OnlineMarksEditor({
  assessmentId,
  trainerEntryOpen,
  trainerCatEntryOpen = trainerEntryOpen,
  trainerExamEntryOpen = false,
  workflowStatus,
  componentSubmissions,
  students,
  allowDraftDownload = false,
}: {
  assessmentId: string;
  trainerEntryOpen: boolean;
  trainerCatEntryOpen?: boolean;
  trainerExamEntryOpen?: boolean;
  workflowStatus: string | null;
  componentSubmissions: ComponentSubmission[];
  students: StudentRow[];
  allowDraftDownload?: boolean;
}) {
  const router = useRouter();

  const [values, setValues] = useState<InputValues>(() => {
    const initialCatSubmitted = componentSubmissions.some((s) => s.component === 'cat');
    return Object.fromEntries(
      students.map((student) => [
        student.studentId,
        {
          assignment: toInput(student.initialMarks.assignment),
          presentation: toInput(student.initialMarks.presentation),
          rat: toInput(student.initialMarks.rat),
          cat:
            student.catAbsent || (initialCatSubmitted && student.initialMarks.cat === null)
              ? 'AB'
              : toInput(student.initialMarks.cat),
          exam:
            student.attendanceStatus === 'absent'
              ? (student.initialMarks.exam !== null ? toInput(student.initialMarks.exam) : 'AB')
              : toInput(student.initialMarks.exam),
        },
      ]),
    );
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(10);

  const [busy, setBusy] = useState<'save' | 'submit' | 'download' | 'reopen' | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved' | 'error'>('saved');
  const [isDirty, setIsDirty] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visibleComponent, setVisibleComponent] = useState<'all' | OnlineMarkComponentKey>('all');
  const [submissions, setSubmissions] = useState<ComponentSubmission[]>(componentSubmissions);
  const [revisionDialogOpen, setRevisionDialogOpen] = useState(false);
  const [revisionReason, setRevisionReason] = useState('');
  const [closedNoticeDialogOpen, setClosedNoticeDialogOpen] = useState(false);
  const [submitConfirmType, setSubmitConfirmType] = useState<'cat' | 'final' | null>(null);

  const handleRequestEditMarks = () => {
    if (!trainerEntryOpen) {
      setClosedNoticeDialogOpen(true);
      return;
    }
    setRevisionReason('');
    setRevisionDialogOpen(true);
  };

  const [prevComponentSubmissions, setPrevComponentSubmissions] = useState(componentSubmissions);
  if (prevComponentSubmissions !== componentSubmissions) {
    setPrevComponentSubmissions(componentSubmissions);
    setSubmissions(componentSubmissions);
  }


  const editable = trainerEntryOpen && canEditOnlineMarks(workflowStatus);

  const isSingleMode = visibleComponent !== 'all';
  const singleComponent = isSingleMode
    ? onlineMarkComponents.find((c) => c.key === visibleComponent)
    : null;

  const parsedRows = useMemo(
    () =>
      students.map((student, studentIndex) => {
        const studentValues = values[student.studentId];

        const assignment = parseOnlineMarkInput(
          studentValues?.assignment ?? '',
          5,
        );

        const presentation = parseOnlineMarkInput(
          studentValues?.presentation ?? '',
          10,
        );

        const rat = parseOnlineMarkInput(studentValues?.rat ?? '', 15);

        const catParsed = parseOnlineMarkInput(
          studentValues?.cat ?? '',
          15,
          true,
        );

        const isAbsentCat = catParsed.mark !== null
          ? false
          : Boolean(
              catParsed.isAbsent ||
              studentValues?.cat?.trim().toUpperCase() === 'AB',
            );

        const cat: ParsedOnlineMarkInput = {
          ...catParsed,
          isAbsent: isAbsentCat,
        };

        const examParsed = parseOnlineMarkInput(
          studentValues?.exam ?? '',
          70,
          true,
        );

        const isAbsent = examParsed.mark !== null
          ? false
          : Boolean(
              examParsed.isAbsent ||
              student.attendanceStatus === 'absent' ||
              studentValues?.exam?.trim().toUpperCase() === 'AB',
            );

        const exam: ParsedOnlineMarkInput = {
          ...examParsed,
          isAbsent,
        };

        const marks: OnlineMarkValues = {
          assignment: assignment.mark,
          presentation: presentation.mark,
          rat: rat.mark,
          cat: isAbsentCat ? null : cat.mark,
          exam: isAbsent ? null : exam.mark,
        };

        return {
          studentIndex,
          student,
          marks,
          isAbsent,
          catAbsent: isAbsentCat,
          fields: {
            assignment,
            presentation,
            rat,
            cat,
            exam,
          },
          missing: missingOnlineComponentCount({
            values: marks,
            absent: isAbsent,
          }),
          ratCatAverage: calculateRatCatAverage({
            rat: marks.rat,
            cat: marks.cat,
          }),
          total: calculateOnlineFinalTotal(
            marks,
            isAbsent,
          ),
        };
      }),
    [students, values],
  );

  // Search Filter
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return parsedRows;
    return parsedRows.filter(
      (row) =>
        row.student.fullName.toLowerCase().includes(q) ||
        row.student.admissionNumber.toLowerCase().includes(q) ||
        (row.student.cohortName && row.student.cohortName.toLowerCase().includes(q)),
    );
  }, [parsedRows, searchQuery]);

  // Pagination Logic
  const totalItems = filteredRows.length;
  const totalPages =
    pageSize === 'all'
      ? 1
      : Math.max(1, Math.ceil(totalItems / (pageSize as number)));

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedRows = useMemo(() => {
    if (pageSize === 'all') return filteredRows;
    const size = pageSize as number;
    const start = (safeCurrentPage - 1) * size;
    return filteredRows.slice(start, start + size);
  }, [filteredRows, safeCurrentPage, pageSize]);

  const startIndex =
    pageSize === 'all'
      ? 1
      : totalItems === 0
        ? 0
        : (safeCurrentPage - 1) * (pageSize as number) + 1;

  const endIndex =
    pageSize === 'all'
      ? totalItems
      : Math.min(totalItems, safeCurrentPage * (pageSize as number));

  const invalid = parsedRows
    .flatMap((row) =>
      Object.entries(row.fields).map(([key, value]) => ({
        student: row.student,
        key,
        value,
      })),
    )
    .find((item) => !item.value.valid);

  function componentIsSubmitted(component: OnlineMarkComponentKey, cohortId: string | null) {
    return submissions.some((submission) =>
      submission.component === component && (cohortId === null || submission.cohortId === null || submission.cohortId === cohortId),
    );
  }

  function componentSubmittedForAllStudents(component: OnlineMarkComponentKey) {
    return students.length > 0 && students.every((student) => componentIsSubmitted(component, student.cohortId));
  }

  const unfilledSummary = useMemo(
    () => getUnfilledColumnsSummary(parsedRows),
    [parsedRows],
  );

  const getMissingForComponent = (key: OnlineMarkComponentKey) => {
    switch (key) {
      case 'assignment': return unfilledSummary.missingAssignment;
      case 'presentation': return unfilledSummary.missingPresentation;
      case 'rat': return unfilledSummary.missingRat;
      case 'cat': return unfilledSummary.missingCat;
      case 'exam': return unfilledSummary.missingExam;
      default: return 0;
    }
  };

  const catSubmitted = componentSubmittedForAllStudents('cat');
  const finalSubmitted = componentSubmittedForAllStudents('exam') || !editable;

  const selectedComponentAlreadyComplete =
    visibleComponent === 'cat'
      ? catSubmitted
      : visibleComponent === 'all' || visibleComponent === 'exam'
        ? finalSubmitted
        : componentSubmittedForAllStudents(visibleComponent);

  const invalidCatRow = parsedRows
    .map((row) => ({
      student: row.student,
      value: row.fields.cat,
      isAbsent: row.fields.cat.isAbsent,
    }))
    .find((row) => !row.value.valid && !row.isAbsent);

  const invalidForSelectedComponent = visibleComponent === 'all'
    ? invalid
    : visibleComponent === 'cat'
      ? invalidCatRow
      : parsedRows
        .map((row) => ({
          student: row.student,
          value: row.fields[visibleComponent],
          isAbsent:
            visibleComponent === 'exam'
              ? row.isAbsent
              : false,
        }))
        .find((row) => !row.value.valid && !row.isAbsent);

  const absent = parsedRows.filter((row) => row.isAbsent).length;
  const missing = parsedRows.reduce((sum, row) => sum + row.missing, 0);
  const hasEnteredMarks = Object.values(values).some((studentValues) =>
    Object.values(studentValues).some((value) => value.trim().length > 0),
  );

  const absentCatStudents = useMemo(
    () =>
      parsedRows.filter(
        (row) =>
          row.fields.cat.isAbsent ||
          row.marks.cat === null ||
          !values[row.student.studentId]?.cat?.trim() ||
          values[row.student.studentId]?.cat?.trim().toUpperCase() === 'AB',
      ),
    [parsedRows, values],
  );

  const absentExamStudents = useMemo(
    () =>
      parsedRows.filter(
        (row) =>
          row.isAbsent ||
          row.marks.exam === null ||
          !values[row.student.studentId]?.exam?.trim() ||
          values[row.student.studentId]?.exam?.trim().toUpperCase() === 'AB',
      ),
    [parsedRows, values],
  );

  const missingCourseworkCount =
    unfilledSummary.missingAssignment +
    unfilledSummary.missingPresentation +
    unfilledSummary.missingRat +
    unfilledSummary.missingCat;

  function setField(
    studentId: string,
    key: 'assignment' | 'presentation' | 'rat' | 'cat' | 'exam',
    value: string,
  ) {
    setIsDirty(true);
    setSaveStatus('unsaved');
    setValues((current) => ({
      ...current,
      [studentId]: {
        ...current[studentId],
        [key]: value,
      },
    }));
  }

  // Automatic background save for continuous grading
  useEffect(() => {
    if (!isDirty || !editable) return;

    const hasInvalid = parsedRows.some((row) =>
      !row.fields.assignment.valid ||
      !row.fields.presentation.valid ||
      !row.fields.rat.valid ||
      !row.fields.cat.valid ||
      (!row.isAbsent && !row.fields.exam.valid)
    );

    if (hasInvalid) return;

    const timer = setTimeout(async () => {
      setSaveStatus('saving');
      try {
        const response = await fetch(
          `/api/staff/assessment/${assessmentId}/online/save`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              component: 'all',
              entries: parsedRows.map((row) => ({
                studentId: row.student.studentId,
                assignment: row.marks.assignment,
                presentation: row.marks.presentation,
                rat: row.marks.rat,
                cat: row.marks.cat,
                catAbsent: row.fields.cat.isAbsent,
                exam: row.isAbsent ? null : row.marks.exam,
              })),
            }),
          },
        );

        if (response.ok) {
          setIsDirty(false);
          setSaveStatus('saved');
        } else {
          setSaveStatus('error');
        }
      } catch {
        setSaveStatus('error');
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [values, isDirty, editable, parsedRows, assessmentId]);

  function handleKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    currentRow: number,
    currentCol: number,
  ) {
    const input = e.currentTarget;
    const key = e.key;

    let deltaRow = 0;
    let deltaCol = 0;

    if (key === 'ArrowDown') {
      deltaRow = 1;
    } else if (key === 'ArrowUp') {
      deltaRow = -1;
    } else if (key === 'Enter') {
      deltaRow = e.shiftKey ? -1 : 1;
    } else if (key === 'Tab') {
      deltaCol = e.shiftKey ? -1 : 1;
    } else if (key === 'ArrowRight') {
      const isAtEnd = input.selectionEnd === input.value.length;
      const isAllSelected =
        input.selectionStart === 0 && input.selectionEnd === input.value.length;
      if (input.value === '' || isAtEnd || isAllSelected) {
        deltaCol = 1;
      } else {
        return;
      }
    } else if (key === 'ArrowLeft') {
      const isAtStart = input.selectionStart === 0 && input.selectionEnd === 0;
      const isAllSelected =
        input.selectionStart === 0 && input.selectionEnd === input.value.length;
      if (input.value === '' || isAtStart || isAllSelected) {
        deltaCol = -1;
      } else {
        return;
      }
    } else {
      return;
    }

    const container = input.closest('section') || document;
    const totalCols = isSingleMode ? 1 : onlineMarkComponents.length;
    const totalRows = paginatedRows.length;

    let targetRow = currentRow;
    let targetCol = currentCol;
    let foundTarget: HTMLInputElement | null = null;

    const maxSteps = totalRows * totalCols + 5;
    for (let step = 1; step <= maxSteps; step += 1) {
      if (deltaRow !== 0) {
        targetRow += deltaRow;
      }
      if (deltaCol !== 0) {
        targetCol += deltaCol;
        if (targetCol >= totalCols) {
          targetCol = 0;
          targetRow += 1;
        } else if (targetCol < 0) {
          targetCol = totalCols - 1;
          targetRow -= 1;
        }
      }

      if (targetRow < 0 || targetRow >= totalRows) break;

      const candidate = container.querySelector<HTMLInputElement>(
        `input[data-mark-cell="true"][data-mark-row="${targetRow}"][data-mark-col="${targetCol}"]:not(:disabled)`,
      );

      if (candidate) {
        foundTarget = candidate;
        break;
      }
    }

    if (foundTarget) {
      e.preventDefault();
      foundTarget.focus();
      foundTarget.select();
    }
  }

  async function saveDraft({ silent = false } = {}) {
    const invalidToSave = invalidForSelectedComponent;
    if (invalidToSave) {
      setError(
        `${invalidToSave.student.fullName}: ${invalidToSave.value.message ?? 'Invalid mark.'}`,
      );
      return false;
    }

    setBusy('save');
    setError(null);
    if (!silent) setMessage(null);

    try {
      const response = await fetch(
        `/api/staff/assessment/${assessmentId}/online/save`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            component: visibleComponent,
            entries: parsedRows.map((row) => ({
              studentId: row.student.studentId,
              assignment: row.marks.assignment,
              presentation: row.marks.presentation,
              rat: row.marks.rat,
              cat: row.marks.cat,
              catAbsent: row.fields.cat.isAbsent,
              exam:
                row.isAbsent
                  ? null
                  : row.marks.exam,
            })),
          }),
        },
      );

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(payload?.message ?? 'Draft marks could not be saved.');
        return false;
      }

      if (!silent) {
        setMessage('Draft saved.');
      }

      return true;
    } finally {
      setBusy(null);
    }
  }

  async function submitMarks(targetComponent: 'cat' | 'selected' = 'selected') {
    const isCatSubmit = targetComponent === 'cat' || visibleComponent === 'cat';

    if (!isCatSubmit && ['assignment', 'presentation', 'rat'].includes(visibleComponent)) {
      setError(
        'Coursework marks (Assignment, Presentation, RAT) are saved automatically and submitted together with final exam marks at the end of the semester.',
      );
      return;
    }

    if (isCatSubmit) {
      if (catSubmitted) {
        setError('CAT marks have already been submitted.');
        return;
      }
      if (invalidCatRow) {
        setError(
          `${invalidCatRow.student.fullName}: ${invalidCatRow.value.message ?? 'Invalid mark.'}`,
        );
        return;
      }

      if (absentCatStudents.length > 0) {
        setSubmitConfirmType('cat');
        return;
      }

      await executeCatSubmit();
      return;
    }

    // Milestone 2: Final marks submission ('all' or 'exam')
    if (finalSubmitted) {
      setError('Final marks have already been submitted.');
      return;
    }
    if (!catSubmitted) {
      setError('Submit CAT marks before submitting final marks.');
      return;
    }
    if (invalid) {
      setError(
        `${invalid.student.fullName}: ${invalid.value.message ?? 'Invalid mark.'}`,
      );
      return;
    }

    if (absentExamStudents.length > 0 || missingCourseworkCount > 0) {
      setSubmitConfirmType('final');
      return;
    }

    await executeFinalSubmit();
  }

  async function executeCatSubmit() {
    setSubmitConfirmType(null);
    setBusy('submit');
    setError(null);
    setMessage(null);

    // If there were unentered/absent students, update their local values to 'AB'
    if (absentCatStudents.length > 0) {
      setValues((current) => {
        const next = { ...current };
        for (const row of absentCatStudents) {
          next[row.student.studentId] = {
            ...next[row.student.studentId],
            cat: 'AB',
          };
        }
        return next;
      });
    }

    try {
      const response = await fetch(
        `/api/staff/assessment/${assessmentId}/online/submit`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            component: 'cat',
            entries: parsedRows.map((row) => {
              const isAbsentCat =
                row.fields.cat.isAbsent ||
                row.marks.cat === null ||
                !values[row.student.studentId]?.cat?.trim() ||
                values[row.student.studentId]?.cat?.trim().toUpperCase() === 'AB';
              return {
                studentId: row.student.studentId,
                assignment: row.marks.assignment,
                presentation: row.marks.presentation,
                rat: row.marks.rat,
                cat: isAbsentCat ? null : row.marks.cat,
                catAbsent: isAbsentCat,
                exam: row.isAbsent ? null : row.marks.exam,
                attendanceStatus: row.isAbsent ? 'absent' : 'expected',
              };
            }),
          }),
        },
      );

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(payload?.message ?? 'CAT marks could not be submitted.');
        return;
      }

      setSubmissions((current) => [
        ...current.filter((s) => s.component !== 'cat'),
        { component: 'cat', cohortId: null, submittedAt: new Date().toISOString() },
      ]);
      setMessage('CAT marks submitted successfully. Unentered students recorded as Absent (AB).');
      router.refresh();
    } catch {
      setError('Failed to submit CAT marks.');
    } finally {
      setBusy(null);
    }
  }

  async function executeFinalSubmit() {
    setSubmitConfirmType(null);
    setBusy('submit');
    setError(null);
    setMessage(null);

    // Update local state: record unentered/absent exam students as 'AB', and unentered coursework as '0'
    setValues((current) => {
      const next = { ...current };
      for (const row of absentExamStudents) {
        next[row.student.studentId] = {
          ...next[row.student.studentId],
          exam: 'AB',
        };
      }
      for (const row of parsedRows) {
        const sId = row.student.studentId;
        const cur = next[sId];
        if (cur) {
          let updated = false;
          const updatedStudent = { ...cur };
          if (!updatedStudent.assignment?.trim()) {
            updatedStudent.assignment = '0';
            updated = true;
          }
          if (!updatedStudent.presentation?.trim()) {
            updatedStudent.presentation = '0';
            updated = true;
          }
          if (!updatedStudent.rat?.trim()) {
            updatedStudent.rat = '0';
            updated = true;
          }
          if (updated) {
            next[sId] = updatedStudent;
          }
        }
      }
      return next;
    });

    try {
      const response = await fetch(
        `/api/staff/assessment/${assessmentId}/online/submit`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            component: 'all',
            entries: parsedRows.map((row) => {
              const isAbsent =
                row.isAbsent ||
                row.marks.exam === null ||
                !values[row.student.studentId]?.exam?.trim() ||
                values[row.student.studentId]?.exam?.trim().toUpperCase() === 'AB';
              const isCatAbsent =
                row.fields.cat.isAbsent ||
                row.marks.cat === null ||
                !values[row.student.studentId]?.cat?.trim() ||
                values[row.student.studentId]?.cat?.trim().toUpperCase() === 'AB';
              return {
                studentId: row.student.studentId,
                assignment: row.marks.assignment ?? 0,
                presentation: row.marks.presentation ?? 0,
                rat: row.marks.rat ?? 0,
                cat: isCatAbsent ? 0 : (row.marks.cat ?? 0),
                catAbsent: isCatAbsent,
                exam: isAbsent ? null : row.marks.exam,
                attendanceStatus: isAbsent ? 'absent' : 'expected',
              };
            }),
          }),
        },
      );

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setError(payload?.message ?? 'Final marks could not be submitted.');
        return;
      }

      const allComps = ['assignment', 'presentation', 'rat', 'cat', 'exam'];
      const now = new Date().toISOString();
      setSubmissions(allComps.map((comp) => ({ component: comp, cohortId: null, submittedAt: now })));
      setMessage('Final marks submitted and markbook finalized successfully. Unentered students recorded as Absent (AB).');
      router.refresh();
    } catch {
      setError('Failed to submit final marks.');
    } finally {
      setBusy(null);
    }
  }

  async function reopenComponent() {
    const targetComp = visibleComponent === 'all' || visibleComponent === 'exam' ? 'all' : visibleComponent;
    if (!revisionReason.trim()) return;
    setBusy('reopen');
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/staff/assessment/${assessmentId}/online/reopen`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            component: targetComp,
            reason: revisionReason.trim(),
          }),
        },
      );

      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 403 || payload?.message?.toLowerCase().includes('closed')) {
          setRevisionDialogOpen(false);
          setClosedNoticeDialogOpen(true);
          return;
        }
        setError(payload?.message ?? 'Marks could not be unlocked.');
        return;
      }

      if (targetComp === 'all') {
        setSubmissions([]);
      } else {
        setSubmissions((current) =>
          current.filter((sub) => sub.component !== targetComp),
        );
      }
      setRevisionDialogOpen(false);
      setRevisionReason('');
      setMessage(`${targetComp === 'all' ? 'Final' : singleComponent?.label ?? targetComp} marks unlocked for revision. You can now edit and re-save or re-submit.`);
      router.refresh();
    } catch {
      setError('Failed to unlock component marks.');
    } finally {
      setBusy(null);
    }
  }

  async function downloadExcel(targetType?: 'cat' | 'final') {
    const type = targetType ?? (visibleComponent === 'cat' ? 'cat' : finalSubmitted ? 'final' : catSubmitted ? 'cat' : 'final');
    setBusy('download');
    setError(null);
    try {
      if (editable) {
        const saved = await saveDraft({ silent: true });
        if (!saved) return;
      }

      const response = await fetch(
        `/api/staff/assessment/${assessmentId}/markbook?type=${type}${allowDraftDownload && !catSubmitted && !finalSubmitted ? '&draft=1' : ''}`,
        { method: 'POST' },
      );

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        setError(payload?.message ?? 'Excel marksheet could not be generated.');
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get('content-disposition');
      const filenameMatch = disposition?.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i);
      const filename = filenameMatch?.[1]
        ? decodeURIComponent(filenameMatch[1])
        : (filenameMatch?.[2] ?? `${type === 'cat' ? 'CAT' : 'Final'} Marksheet.xlsx`);

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download Excel marksheet.');
    } finally {
      setBusy(null);
    }
  }

  function applyBulkUploadedMarks(matched: MatchedBulkStudentResult[]) {
    if (matched.length === 0) return;
    const studentCohortById = new Map(
      students.map((student) => [student.studentId, student.cohortId]),
    );
    const studentAttendanceById = new Map(
      students.map((student) => [student.studentId, student.attendanceStatus]),
    );

    setValues((prev) => {
      const next: InputValues = { ...prev };
      for (const row of matched) {
        const current = next[row.studentId];
        if (!current) continue;
        const cohortId = studentCohortById.get(row.studentId) ?? null;
        const isAbsentExam = studentAttendanceById.get(row.studentId) === 'absent';
        const assignmentLocked = !trainerCatEntryOpen || componentIsSubmitted('assignment', cohortId);
        const presentationLocked = !trainerCatEntryOpen || componentIsSubmitted('presentation', cohortId);
        const ratLocked = !trainerCatEntryOpen || componentIsSubmitted('rat', cohortId);
        const catLocked = !trainerCatEntryOpen || componentIsSubmitted('cat', cohortId);
        const examLocked = !trainerExamEntryOpen || componentIsSubmitted('exam', cohortId) || isAbsentExam;

        next[row.studentId] = {
          assignment: assignmentLocked ? current.assignment : (row.assignment === null ? current.assignment : String(row.assignment)),
          presentation: presentationLocked ? current.presentation : (row.presentation === null ? current.presentation : String(row.presentation)),
          rat: ratLocked ? current.rat : (row.rat === null ? current.rat : String(row.rat)),
          cat: catLocked ? current.cat : (row.cat === null ? current.cat : String(row.cat)),
          exam: examLocked ? current.exam : (row.exam === null ? current.exam : String(row.exam)),
        };
      }
      return next;
    });
    setIsDirty(true);
    setSaveStatus('unsaved');
    setError(null);
    setMessage(`Loaded marks for ${matched.length} student${matched.length === 1 ? '' : 's'} from spreadsheet. Review and save changes.`);
  }

  return (
    <div className="space-y-3.5">
      {!trainerEntryOpen ? (
        <section className="rounded-xl border border-warning-border bg-warning-surface px-4 py-3 text-xs font-semibold text-warning-ink">
          Mark entry is locked by the department.
        </section>
      ) : null}
      {/* Draft Save Reminders */}
      {editable && trainerCatEntryOpen && !catSubmitted && parsedRows.some((row) => row.marks.cat !== null) ? (
        <section className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
          <AlertCircle className="size-3.5 shrink-0 text-amber-700" />
          <span>CAT marks saved as draft · Submit when ready</span>
        </section>
      ) : null}
      {editable && trainerExamEntryOpen && catSubmitted && !finalSubmitted && parsedRows.some((row) => row.marks.exam !== null) ? (
        <section className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
          <AlertCircle className="size-3.5 shrink-0 text-amber-700" />
          <span>Exam marks saved as draft · Submit when ready</span>
        </section>
      ) : null}
      {/* Sleek Compact Stats Strip */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-slate-300 bg-[#fbf9f1] px-3.5 py-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700">
          <span>
            <strong className="text-slate-950">{students.length}</strong> Students
          </span>
          {absent > 0 ? (
            <span className="text-amber-800">
              · <strong>{absent}</strong> Absent
            </span>
          ) : null}
          {editable ? (
            <span className="flex items-center gap-1.5 text-[11px] font-medium border-l border-slate-300 pl-3">
              {saveStatus === 'saving' ? (
                <span className="flex items-center gap-1 text-slate-500">
                  <LoaderCircle className="size-3 animate-spin" /> Saving...
                </span>
              ) : saveStatus === 'saved' ? (
                <span className="flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="size-3 text-emerald-600" /> All changes saved
                </span>
              ) : saveStatus === 'unsaved' ? (
                <span className="flex items-center gap-1 text-slate-400">
                  Unsaved changes
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-700">
                  <AlertCircle className="size-3 text-amber-600" /> Save failed
                </span>
              )}
            </span>
          ) : null}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          <Badge variant="neutral" className="shrink-0 rounded-none border border-slate-300 bg-[#fffdf5] font-semibold text-slate-800">Scale /100</Badge>
          {editable ? (
            <>
              <a
                href={`/api/staff/assessment/${assessmentId}/online/template`}
                download
                className="inline-flex min-h-10 sm:min-h-8 h-auto flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
                title="Download pre-filled Excel marks template"
              >
                <Download className="size-3.5 text-primary" aria-hidden="true" />
                <span>Excel Template</span>
              </a>
              <BulkUploadDialog
                assessmentId={assessmentId}
                mode="staff"
                onAppliedToEditor={applyBulkUploadedMarks}
                onSaveSuccess={() => router.refresh()}
                trigger={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy !== null}
                    className="min-h-10 sm:min-h-8 h-auto flex-1 py-1.5 sm:flex-initial gap-1.5 border-primary/30 bg-white text-xs font-semibold text-primary shadow-2xs hover:bg-primary-soft"
                  >
                    <Upload className="size-3.5" aria-hidden="true" />
                    <span>Upload Excel</span>
                  </Button>
                }
              />
            </>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10 sm:min-h-8 h-auto flex-1 py-1.5 sm:flex-initial"
            disabled={busy !== null || (!catSubmitted && !finalSubmitted && (!allowDraftDownload || !editable || !hasEnteredMarks))}
            onClick={() => void downloadExcel()}
            leadingIcon={
              busy === 'download' ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )
            }
          >
            {finalSubmitted ? 'Download Final Marksheet' : catSubmitted ? 'Download CAT Marksheet' : allowDraftDownload && hasEnteredMarks ? 'Download Draft Marksheet' : 'Marksheet (Submit to download)'}
          </Button>
        </div>
      </section>

      {/* Mode Switcher & Search Filter */}
      <section className="space-y-2.5 rounded-none border border-slate-300 bg-[#fbf9f1] p-2.5 sm:p-3 shadow-2xs">
        {/* Component Tabs */}
        <div className="space-y-2 pb-0.5">
          <span className="block px-1 text-[9px] font-bold uppercase tracking-wide text-slate-600">
            Mode:
          </span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:flex lg:flex-wrap">
          <button
            type="button"
            onClick={() => setVisibleComponent('all')}
            className={`min-h-9 w-full rounded-none px-1.5 text-[11px] font-bold leading-4 transition lg:min-h-8 lg:w-auto lg:px-2.5 ${
              visibleComponent === 'all'
                ? 'bg-[#0b4f4a] text-white shadow-2xs'
                : 'border border-slate-300 bg-[#fffdf5] text-slate-800 hover:bg-[#f2ece0]'
            }`}
          >
            All marks
          </button>
          {onlineMarkComponents.map((component) => (
            <button
              key={component.key}
              type="button"
              onClick={() => setVisibleComponent(component.key)}
              className={`min-h-9 w-full rounded-none px-1.5 text-[11px] font-bold leading-4 transition lg:min-h-8 lg:w-auto lg:px-2.5 ${
                visibleComponent === component.key
                  ? 'bg-[#0b4f4a] text-white shadow-2xs'
                  : 'border border-slate-300 bg-[#fffdf5] text-slate-800 hover:bg-[#f2ece0]'
              }`}
            >
            {component.label} /{component.maximum}{componentSubmittedForAllStudents(component.key) ? ' ✓' : ''}
            </button>
          ))}
          </div>
        </div>

        {/* Search Bar & Page Size Selector */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <div className="relative min-w-0 flex-1 basis-48">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by student name or admission no..."
              className="h-8 w-full rounded-none border border-slate-300 bg-[#fffdf5] pl-8 pr-8 text-[11px] text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-[#0b4f4a] focus:bg-white focus:ring-2 focus:ring-[#0b4f4a]/20"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="text-[11px] font-semibold">Show:</span>
            <div className="flex items-center gap-1">
              {[10, 25, 'all'].map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    setPageSize(size as number | 'all');
                    setCurrentPage(1);
                  }}
                  className={`h-7 rounded-none px-2 text-[11px] font-bold transition ${
                    pageSize === size
                      ? 'bg-[#0b4f4a] text-white shadow-2xs'
                      : 'border border-slate-300 bg-[#fffdf5] text-slate-800 hover:bg-[#f2ece0]'
                  }`}
                >
                  {size === 'all' ? 'All' : size}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Submitted Component Status Banner */}
      {selectedComponentAlreadyComplete && singleComponent ? (
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-600 shrink-0" aria-hidden="true" />
            <span>
              <strong>{singleComponent.label}</strong> marks have been submitted and are currently locked.
            </span>
          </div>
          {canEditOnlineMarks(workflowStatus) ? (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleRequestEditMarks}
              className="inline-flex items-center gap-1.5 rounded-none border border-amber-400 bg-white px-2.5 py-1 text-xs font-bold text-amber-900 shadow-2xs transition hover:bg-amber-100"
            >
              <RotateCcw className="size-3.5 text-amber-700" />
              <span>Revise / Edit</span>
            </button>
          ) : null}
        </section>
      ) : null}

      {/* Main Table / List View */}
      {isSingleMode && singleComponent ? (
        /* SINGLE ENTRY MODE: Guaranteed 100% visible on all mobile screens without truncation */
        <section className="overflow-hidden rounded-none border border-slate-400 bg-[#fffdf5] shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-400 bg-[#e8e0d0] px-3.5 py-2.5 text-[10px] font-bold uppercase tracking-wide text-slate-900">
            <span>Student</span>
            <span className="shrink-0 text-right">
              {singleComponent.label} /{singleComponent.maximum}
            </span>
          </div>

          {paginatedRows.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-slate-600 font-medium">
              No students match &ldquo;{searchQuery}&rdquo;
            </div>
          ) : (
            <div className="divide-y divide-slate-300">
              {paginatedRows.map((row, rowIndex) => {
                const key = singleComponent.key;
                const field = row.fields[key];
                const isExamAbsent = key === 'exam' && row.isAbsent;
                const isCatAbsent = key === 'cat' && row.fields.cat.isAbsent;
                const isAbsentField = isExamAbsent || isCatAbsent;

                return (
                  <div
                    key={row.student.studentId}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition hover:bg-[#fbf9f1]"
                  >
                    {/* Left: Student Name & ID */}
                    <div className="min-w-0 flex-1 pr-1">
                      <p className="text-xs font-bold text-slate-900 leading-tight truncate">
                        {row.student.fullName}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                        <span>{row.student.admissionNumber}</span>
                        {row.total !== null ? (
                          <span className="font-bold text-[#0b4f4a]">
                            · {Math.round(row.total)}/100
                          </span>
                        ) : null}
                      </div>
                      {isAbsentField ? (
                        <Badge variant="warning" className="mt-0.5 rounded-none text-[9px] py-0 px-1 font-bold">
                          Absent (AB)
                        </Badge>
                      ) : null}
                    </div>

                    {/* Right: Input box (shrink-0, fixed width w-20, NEVER truncated) */}
                    <div className="shrink-0">
                      <div>
                        <input
                          data-mark-cell="true"
                          data-mark-row={rowIndex}
                          data-mark-col={0}
                          data-student-index={row.studentIndex}
                          data-component-key={key}
                          data-mark-absent={isAbsentField}
                          value={values[row.student.studentId]?.[key] ?? ''}
                          type="text"
                          inputMode={['exam', 'cat'].includes(key) ? 'text' : 'decimal'}
                          autoComplete="off"
                          autoCorrect="off"
                          spellCheck={false}
                          placeholder={
                            ['assignment', 'presentation', 'rat'].includes(key)
                              ? '0'
                              : isAbsentField
                                ? 'AB'
                                : '—'
                          }
                          disabled={!editable || busy !== null || componentIsSubmitted(key, row.student.cohortId) || (key === 'exam' && !trainerExamEntryOpen)}
                          title={key === 'exam' && !trainerExamEntryOpen ? 'Final exam mark entry is locked by HOD' : undefined}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(event) =>
                            setField(
                              row.student.studentId,
                              key,
                              event.target.value,
                            )
                          }
                          onKeyDown={(e) =>
                            handleKeyDown(e, rowIndex, 0)
                          }
                          aria-label={`${key} mark for ${row.student.fullName}`}
                          className={`h-10 w-20 rounded-none border px-2 text-center text-base font-bold outline-none transition placeholder:text-slate-600 placeholder:opacity-100 placeholder:font-bold focus:border-[#0b4f4a] focus:ring-2 focus:ring-[#0b4f4a]/20 disabled:bg-[#eee8d7] disabled:text-slate-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                            isAbsentField
                              ? 'border-amber-400 bg-amber-50 text-amber-950 font-bold'
                              : 'border-slate-400 bg-[#FFF3B0] text-slate-950 focus:border-[#0b4f4a]'
                          } ${
                            !field.valid ? 'border-red-600 focus:ring-red-600/20' : ''
                          }`}
                        />
                        {!field.valid ? (
                          <p className="mt-0.5 text-right text-[9px] font-semibold text-red-600">
                            {field.message}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* ALL MARKS MODE: Full scrollable spreadsheet table */
        <section className="overflow-x-auto rounded-none border border-slate-400 bg-[#fffdf5] shadow-2xs">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="bg-[#e8e0d0] border-b border-slate-400 text-[10px] font-bold uppercase tracking-wide text-slate-900">
              <tr>
                <th className="px-3 py-2.5">Student</th>
                {onlineMarkComponents.map((c) => (
                  <th key={c.key} className="px-2 py-2.5 text-center">
                    {c.label} /{c.maximum}
                  </th>
                ))}
                <th className="px-2 py-2.5 text-center">RAT/CAT /15</th>
                <th className="px-3 py-2.5 text-center">Total /100</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-xs text-slate-500"
                  >
                    No students match &ldquo;{searchQuery}&rdquo;
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row, rowIndex) => (
                  <tr
                    key={row.student.studentId}
                    className="align-middle transition hover:bg-[#fbf9f1]"
                  >
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <p className="text-xs font-bold text-slate-900 whitespace-nowrap">
                        {row.student.fullName}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                        <span className="font-mono whitespace-nowrap">{row.student.admissionNumber}</span>
                        {row.isAbsent ? (
                          <Badge variant="warning" className="rounded-none text-[9px] font-bold">
                            Exam absent (AB)
                          </Badge>
                        ) : row.fields.cat.isAbsent ? (
                          <Badge variant="warning" className="rounded-none text-[9px] font-bold">
                            CAT absent (AB)
                          </Badge>
                        ) : null}
                      </div>
                    </td>

                    {onlineMarkComponents.map(({ key }, colIndex) => {
                      const field = row.fields[key];
                      const isAbsentExam = key === 'exam' && row.isAbsent;
                      const isAbsentCat = key === 'cat' && row.fields.cat.isAbsent;
                      const isAbsentField = isAbsentExam || isAbsentCat;

                      return (
                        <td key={key} className="px-1.5 py-2.5">
                          <div className="mx-auto w-16">
                            <input
                              data-mark-cell="true"
                              data-mark-row={rowIndex}
                              data-mark-col={colIndex}
                              data-student-index={row.studentIndex}
                              data-component-key={key}
                              data-mark-absent={isAbsentField}
                              value={values[row.student.studentId]?.[key] ?? ''}
                              type="text"
                              inputMode={['exam', 'cat'].includes(key) ? 'text' : 'decimal'}
                              autoComplete="off"
                              autoCorrect="off"
                              spellCheck={false}
                              placeholder={
                                ['assignment', 'presentation', 'rat'].includes(key)
                                  ? '0'
                                  : isAbsentField
                                    ? 'AB'
                                    : '—'
                              }
                              disabled={!editable || busy !== null || componentIsSubmitted(key, row.student.cohortId) || (key === 'exam' && !trainerExamEntryOpen)}
                          title={key === 'exam' && !trainerExamEntryOpen ? 'Final exam mark entry is locked by HOD' : undefined}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(event) =>
                                setField(
                                  row.student.studentId,
                                  key,
                                  event.target.value,
                                )
                              }
                              onKeyDown={(e) =>
                                handleKeyDown(e, rowIndex, colIndex)
                              }
                              aria-label={`${key} mark for ${row.student.fullName}`}
                              className={`h-9 w-full rounded-none border px-1 text-center text-xs font-bold outline-none transition placeholder:text-slate-600 placeholder:opacity-100 placeholder:font-bold focus:border-[#0b4f4a] focus:ring-2 focus:ring-[#0b4f4a]/20 disabled:bg-[#eee8d7] disabled:text-slate-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                                isAbsentField
                                  ? 'border-amber-400 bg-amber-50 text-amber-950 font-bold'
                                  : 'border-slate-400 bg-[#FFF3B0] text-slate-950 focus:border-[#0b4f4a]'
                              } ${
                                !field.valid ? 'border-red-600 focus:ring-red-600/20' : ''
                              }`}
                            />
                            {!field.valid ? (
                              <p className="mt-0.5 text-center text-[9px] font-semibold text-red-600">
                                {field.message}
                              </p>
                            ) : null}
                          </div>
                        </td>
                      );
                    })}

                    <td className="px-2 py-2.5 text-center text-xs font-bold text-slate-800">
                      {row.ratCatAverage === null
                        ? '—'
                        : Math.round(row.ratCatAverage)}
                    </td>
                    <td className="px-3 py-2.5 text-center text-sm font-extrabold text-slate-950">
                      {row.isAbsent
                        ? 'AB'
                        : row.total === null
                          ? '—'
                          : Math.round(row.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      )}

      {/* Pagination Strip */}
      {totalItems > 0 && pageSize !== 'all' && totalPages > 1 ? (
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-slate-400 bg-[#fbf9f1] px-3.5 py-2.5 text-xs text-slate-800 shadow-2xs">
          <span className="text-[11px] font-semibold">
            Showing <strong className="text-slate-950">{startIndex}–{endIndex}</strong> of <strong className="text-slate-950">{totalItems}</strong> students
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-none border border-slate-400 bg-[#fffdf5] px-2.5 text-xs font-bold text-slate-900 transition hover:bg-[#f2ece0] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" />
              <span>Prev</span>
            </button>

            <span className="px-2 text-[11px] font-bold text-slate-900">
              {safeCurrentPage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-none border border-slate-400 bg-[#fffdf5] px-2.5 text-xs font-bold text-slate-900 transition hover:bg-[#f2ece0] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </section>
      ) : null}

      {/* Feedback Messages */}
      {error ? (
        <p className="rounded-lg border border-danger-border bg-danger-surface px-3 py-2.5 text-[11px] font-semibold text-danger">
          {error}
        </p>
      ) : null}

      {message ? (
        <p className="flex items-center gap-1.5 text-[11px] font-semibold text-success">
          <CheckCircle2 className="size-3.5" aria-hidden="true" />
          {message}
        </p>
      ) : null}

      {/* Action Buttons */}
      <div className="flex w-full flex-col-reverse items-stretch gap-2 border-t border-slate-200 pt-3 pb-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
        {visibleComponent === 'cat' ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 sm:min-h-8 h-auto w-full py-2 sm:w-auto sm:py-1.5"
            disabled={busy !== null || (!catSubmitted && (!allowDraftDownload || !editable || !hasEnteredMarks))}
            onClick={() => void downloadExcel('cat')}
            leadingIcon={
              busy === 'download' ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )
            }
          >
            {catSubmitted ? 'Download CAT Marksheet (.xlsx)' : allowDraftDownload && hasEnteredMarks ? 'Download Draft CAT Marksheet (.xlsx)' : 'Submit CAT to download'}
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 sm:min-h-8 h-auto w-full py-2 sm:w-auto sm:py-1.5"
            disabled={busy !== null || (!finalSubmitted && !catSubmitted && (!allowDraftDownload || !editable || !hasEnteredMarks))}
            onClick={() => void downloadExcel(finalSubmitted ? 'final' : 'cat')}
            leadingIcon={
              busy === 'download' ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )
            }
          >
            {finalSubmitted
              ? 'Download Final Marksheet (.xlsx)'
              : catSubmitted
                ? 'Download CAT Marksheet (.xlsx)'
                : allowDraftDownload && hasEnteredMarks
                  ? 'Download Draft Marksheet (.xlsx)'
                  : 'Submit marks to download'}
          </Button>
        )}

        {canEditOnlineMarks(workflowStatus) ? (
          <>
            {['assignment', 'presentation', 'rat'].includes(visibleComponent) ? null : visibleComponent === 'cat' ? (
              catSubmitted ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy !== null}
                  onClick={handleRequestEditMarks}
                  className="min-h-11 sm:min-h-8 h-auto w-full py-2 sm:w-auto sm:py-1.5 border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100"
                  leadingIcon={
                    busy === 'reopen' ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="size-3.5 text-amber-700" />
                    )
                  }
                >
                  Revise CAT marks
                </Button>
              ) : trainerCatEntryOpen ? (
                <Button
                  type="button"
                  size="sm"
                  className="min-h-11 sm:min-h-8 h-auto w-full py-2 sm:w-auto sm:py-1.5"
                  disabled={
                    busy !== null ||
                    Boolean(invalidCatRow)
                  }
                  onClick={() => void submitMarks('cat')}
                  leadingIcon={
                    busy === 'submit' ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                      <Send className="size-3.5" />
                    )
                  }
                >
                  Submit CAT marks
                </Button>
              ) : null
            ) : finalSubmitted ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy !== null}
                onClick={handleRequestEditMarks}
                className="min-h-11 sm:min-h-8 h-auto w-full py-2 sm:w-auto sm:py-1.5 border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100"
                leadingIcon={
                  busy === 'reopen' ? (
                    <LoaderCircle className="size-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="size-3.5 text-amber-700" />
                  )
                }
              >
                Revise Final Marks
              </Button>
            ) : !trainerExamEntryOpen ? (
              <>
                <span className="inline-flex min-h-10 sm:min-h-8 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-center text-xs font-semibold text-amber-900">
                  <Lock className="size-3.5 shrink-0 text-amber-700" />
                  <span>Final Exam Entry closed by HOD</span>
                </span>
                {visibleComponent === 'all' && !catSubmitted && trainerCatEntryOpen ? (
                  <Button
                    type="button"
                    size="sm"
                    className="min-h-11 sm:min-h-8 h-auto w-full py-2 sm:w-auto sm:py-1.5"
                    disabled={
                      busy !== null ||
                      Boolean(invalidCatRow)
                    }
                    onClick={() => void submitMarks('cat')}
                    leadingIcon={
                      busy === 'submit' ? (
                        <LoaderCircle className="size-3.5 animate-spin" />
                      ) : (
                        <Send className="size-3.5" />
                      )
                    }
                  >
                    Submit CAT marks
                  </Button>
                ) : null}
              </>
            ) : trainerEntryOpen ? (
              <>
                {visibleComponent === 'all' && !catSubmitted && trainerCatEntryOpen ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11 sm:min-h-8 h-auto w-full py-2 sm:w-auto sm:py-1.5"
                    disabled={
                      busy !== null ||
                      Boolean(invalidCatRow)
                    }
                    onClick={() => void submitMarks('cat')}
                    leadingIcon={
                      busy === 'submit' ? (
                        <LoaderCircle className="size-3.5 animate-spin" />
                      ) : (
                        <Send className="size-3.5" />
                      )
                    }
                  >
                    Submit CAT marks
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  className="min-h-11 sm:min-h-8 h-auto w-full py-2 sm:w-auto sm:py-1.5"
                  disabled={
                    busy !== null ||
                    Boolean(invalid)
                  }
                  onClick={() => void submitMarks()}
                  leadingIcon={
                    busy === 'submit' ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                      <Send className="size-3.5" />
                    )
                  }
                >
                  Submit Final Marks
                </Button>
              </>
            ) : null}
          </>
        ) : null}
      </div>

      {revisionDialogOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Revise {visibleComponent === 'all' || visibleComponent === 'exam' ? 'Final' : singleComponent?.label ?? ''} Marks
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  State why you need to unlock these marks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRevisionDialogOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4">
              <textarea
                id="staff-revision-reason"
                rows={2}
                value={revisionReason}
                onChange={(e) => setRevisionReason(e.target.value)}
                placeholder="e.g. Mark correction or paper re-mark..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-900 focus:bg-white focus:ring-1 focus:ring-slate-900"
                autoFocus
              />
            </div>

            <div className="mt-5 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => setRevisionDialogOpen(false)}
                className="min-h-11 sm:min-h-8 w-full sm:w-auto rounded-lg px-3.5 py-2 sm:py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
              >
                Cancel
              </button>
              <Button
                type="button"
                size="sm"
                disabled={busy !== null || revisionReason.trim().length < 3}
                onClick={() => void reopenComponent()}
                className="min-h-11 sm:min-h-8 h-auto w-full sm:w-auto rounded-lg bg-amber-600 px-3.5 py-2 sm:py-1.5 text-xs font-medium text-white shadow-2xs hover:bg-amber-700"
              >
                {busy === 'reopen' ? <LoaderCircle className="mr-1.5 size-3.5 animate-spin" /> : null}
                Unlock Marks
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {closedNoticeDialogOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <Lock className="size-5" />
              </div>
              <button
                type="button"
                onClick={() => setClosedNoticeDialogOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <h3 className="mt-4 text-base font-semibold text-slate-900">
              Marks Entry Closed
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Marks cannot be edited because the entry period has closed. Please see your Head of Department (HoD) to request reopening.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row sm:justify-end">
              <Button
                type="button"
                size="sm"
                onClick={() => setClosedNoticeDialogOpen(false)}
                className="min-h-11 sm:min-h-8 h-auto w-full sm:w-auto rounded-lg bg-slate-900 px-4 py-2 sm:py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Understood
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {submitConfirmType !== null ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {submitConfirmType === 'cat'
                    ? 'Confirm Student Absence from CAT'
                    : 'Confirm Student Absence from Final Exam'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {submitConfirmType === 'cat'
                    ? 'Please review students explicitly marked AB before submitting.'
                    : 'Please review student exam and coursework statuses before finalizing.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmitConfirmType(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                aria-label="Close modal"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {submitConfirmType === 'cat' ? (
                <>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-bold text-amber-950">
                        Missing CAT Marks ({absentCatStudents.length})
                      </span>
                      <span className="rounded-md bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                        Will Mark: AB
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-900 mb-2 font-medium">
                      These students will be recorded as <strong>Absent (AB)</strong> on the CAT marksheet:
                    </p>
                    <div className="max-h-36 overflow-y-auto divide-y divide-amber-200/60 rounded-lg bg-white border border-amber-200/80 px-2.5">
                      {absentCatStudents.map((row) => (
                        <div key={row.student.studentId} className="flex items-center justify-between py-1.5 text-xs">
                          <span className="font-medium text-slate-800">{row.student.fullName}</span>
                          <span className="font-mono text-[11px] text-slate-500">{row.student.admissionNumber}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {absentExamStudents.length > 0 ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-bold text-amber-950">
                          Absent from Exam ({absentExamStudents.length})
                        </span>
                        <span className="rounded-md bg-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          Grade: AB
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-900 mb-2 font-medium">
                        Confirming will automatically record these students as <strong>Absent from Exam (AB)</strong>:
                      </p>
                      <div className="max-h-36 overflow-y-auto divide-y divide-amber-200/60 rounded-lg bg-white border border-amber-200/80 px-2.5">
                        {absentExamStudents.map((row) => (
                          <div key={row.student.studentId} className="flex items-center justify-between py-1.5 text-xs">
                            <span className="font-medium text-slate-800">{row.student.fullName}</span>
                            <span className="font-mono text-[11px] text-slate-500">{row.student.admissionNumber}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {missingCourseworkCount > 0 ? (
                    <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-700">
                      <span className="size-2 rounded-full bg-amber-500 shrink-0" />
                      <span>
                        <strong className="font-semibold text-slate-900">{missingCourseworkCount} unentered coursework {missingCourseworkCount === 1 ? 'mark' : 'marks'}</strong> will be recorded as <strong>0</strong>.
                      </span>
                    </div>
                  ) : null}
                </>
              )}

              <p className="text-[11px] text-slate-500 leading-normal">
                Marks can still be unlocked for revision while the entry window remains open.
              </p>
            </div>

            <div className="mt-5 flex flex-col-reverse items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => setSubmitConfirmType(null)}
                className="min-h-11 sm:min-h-8 w-full sm:w-auto rounded-lg px-3.5 py-2 sm:py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition"
              >
                Cancel
              </button>
              <Button
                type="button"
                size="sm"
                disabled={busy !== null}
                onClick={() => {
                  if (submitConfirmType === 'cat') {
                    void executeCatSubmit();
                  } else {
                    void executeFinalSubmit();
                  }
                }}
                className="min-h-11 sm:min-h-8 h-auto w-full sm:w-auto rounded-lg bg-[#0b4f4a] px-4 py-2 sm:py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#083e3a]"
              >
                {busy === 'submit' ? <LoaderCircle className="mr-1.5 size-3.5 animate-spin" /> : null}
                Confirm & Submit (Mark AB)
              </Button>
            </div>
          </div>
        </div>
      ) : null}

    </div>
  );
}
