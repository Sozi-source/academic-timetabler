import { describe, expect, it } from 'vitest';

import {
  aggregateAssessmentEntryWindows,
  resolveAssessmentEntryWindow,
} from '@/features/assessment/marks-entry-window';

describe('resolveAssessmentEntryWindow', () => {
  it('returns all closed for null or undefined event rows', () => {
    expect(resolveAssessmentEntryWindow(null)).toEqual({
      trainerEntryOpen: false,
      trainerCatEntryOpen: false,
      trainerExamEntryOpen: false,
    });
    expect(resolveAssessmentEntryWindow(undefined)).toEqual({
      trainerEntryOpen: false,
      trainerCatEntryOpen: false,
      trainerExamEntryOpen: false,
    });
  });

  it('keeps exam entry open independently when phased columns are loaded', () => {
    expect(
      resolveAssessmentEntryWindow({
        status: 'open',
        exam_marks_finalized_at: null,
        trainer_entry_open: true,
        trainer_cat_entry_open: false,
        trainer_exam_entry_open: true,
      }),
    ).toEqual({
      trainerEntryOpen: true,
      trainerCatEntryOpen: false,
      trainerExamEntryOpen: true,
    });
  });

  it('fails closed for exam entry when phased column is absent on legacy rows', () => {
    expect(
      resolveAssessmentEntryWindow({
        status: 'open',
        exam_marks_finalized_at: null,
        trainer_entry_open: true,
      }),
    ).toEqual({
      trainerEntryOpen: true,
      trainerCatEntryOpen: true,
      trainerExamEntryOpen: false,
    });
  });

  it('forces exam entry closed when markbook is closed or exam marks are finalized', () => {
    expect(
      resolveAssessmentEntryWindow({
        status: 'closed',
        exam_marks_finalized_at: null,
        trainer_entry_open: true,
        trainer_cat_entry_open: true,
        trainer_exam_entry_open: true,
      }),
    ).toEqual({
      trainerEntryOpen: false,
      trainerCatEntryOpen: false,
      trainerExamEntryOpen: false,
    });

    expect(
      resolveAssessmentEntryWindow({
        status: 'open',
        exam_marks_finalized_at: '2026-12-20T10:00:00Z',
        trainer_entry_open: true,
        trainer_cat_entry_open: true,
        trainer_exam_entry_open: true,
      }),
    ).toEqual({
      trainerEntryOpen: true,
      trainerCatEntryOpen: true,
      trainerExamEntryOpen: false,
    });
  });
});

describe('aggregateAssessmentEntryWindows', () => {
  it('returns all closed when no events are provided (avoids empty every()=true bug)', () => {
    expect(aggregateAssessmentEntryWindows([])).toEqual({
      trainerEntryOpen: false,
      trainerCatEntryOpen: false,
      trainerExamEntryOpen: false,
    });
  });

  it('requires every sibling event to be open for component gates', () => {
    expect(
      aggregateAssessmentEntryWindows([
        {
          status: 'open',
          exam_marks_finalized_at: null,
          trainer_entry_open: true,
          trainer_cat_entry_open: true,
          trainer_exam_entry_open: true,
        },
        {
          status: 'open',
          exam_marks_finalized_at: null,
          trainer_entry_open: true,
          trainer_cat_entry_open: true,
          trainer_exam_entry_open: false,
        },
      ]),
    ).toEqual({
      trainerEntryOpen: true,
      trainerCatEntryOpen: true,
      trainerExamEntryOpen: false,
    });
  });

  it('reports all open when every sibling event has both phased gates open', () => {
    expect(
      aggregateAssessmentEntryWindows([
        {
          status: 'open',
          exam_marks_finalized_at: null,
          trainer_entry_open: true,
          trainer_cat_entry_open: false,
          trainer_exam_entry_open: true,
        },
        {
          status: 'open',
          exam_marks_finalized_at: null,
          trainer_entry_open: true,
          trainer_cat_entry_open: false,
          trainer_exam_entry_open: true,
        },
      ]),
    ).toEqual({
      trainerEntryOpen: true,
      trainerCatEntryOpen: false,
      trainerExamEntryOpen: true,
    });
  });
});
