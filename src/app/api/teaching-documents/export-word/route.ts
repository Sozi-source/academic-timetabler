import { NextResponse } from 'next/server';
import {
  getDocumentHeaderContext,
  getRecordOfWorkContext,
} from '@/features/teaching-documents/record-of-work-actions';
import { getAuthoritativeSyllabusForAllocation } from '@/features/teaching-documents/authoritative-syllabus/queries';
import {
  buildCourseOutlineFromSyllabus,
  buildSchemeOfWorkFromSyllabus,
} from '@/features/teaching-documents/authoritative-syllabus/generators';
import { getAssessmentMilestones } from '@/features/teaching-documents/assessment-milestones';
import { computeRecordOfWorkSummary } from '@/features/teaching-documents/tvet-standards';
import { buildTVETDocumentDocx } from '@/features/teaching-documents/export-docx';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const allocationId = searchParams.get('allocationId');
    const type = (searchParams.get('type') || 'course_outline') as
      | 'course_outline'
      | 'scheme_of_work'
      | 'record_of_work';

    if (!allocationId) {
      return NextResponse.json({ error: 'Missing allocationId parameter' }, { status: 400 });
    }

    const header = await getDocumentHeaderContext(allocationId);
    if (!header) {
      return NextResponse.json({ error: 'Teaching allocation not found' }, { status: 404 });
    }

    let docxBuffer: Buffer;

    if (type === 'record_of_work') {
      const rowContext = await getRecordOfWorkContext(allocationId);
      const recordOfWork = computeRecordOfWorkSummary(
        header,
        rowContext?.entries ?? [],
      );
      docxBuffer = await buildTVETDocumentDocx('record_of_work', { recordOfWork });
    } else {
      const [lookup, milestones] = await Promise.all([
        getAuthoritativeSyllabusForAllocation(allocationId),
        getAssessmentMilestones(header.academicPeriodId ?? undefined),
      ]);

      if (!lookup.syllabus) {
        return NextResponse.json(
          {
            error:
              lookup.reason ||
              `${header.unitCode} (${header.unitName}) is not yet linked to an approved KNEC syllabus unit.`,
          },
          { status: 400 },
        );
      }

      if (type === 'course_outline') {
        const courseOutline = buildCourseOutlineFromSyllabus(header, lookup.syllabus, milestones);
        docxBuffer = await buildTVETDocumentDocx('course_outline', { courseOutline });
      } else if (type === 'scheme_of_work') {
        const schemeOfWork = buildSchemeOfWorkFromSyllabus(header, lookup.syllabus, milestones);
        docxBuffer = await buildTVETDocumentDocx('scheme_of_work', { schemeOfWork });
      } else {
        return NextResponse.json({ error: 'Unsupported document type' }, { status: 400 });
      }
    }

    const docTypeLabel =
      type === 'scheme_of_work'
        ? 'Scheme_of_Work'
        : type === 'record_of_work'
          ? 'Record_of_Work'
          : 'Course_Outline';
    const cleanUnitName = header.unitName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${cleanUnitName}_${docTypeLabel}.docx`;

    return new NextResponse(docxBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('Error generating TVET Word export:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Export failed' },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { type, courseOutline, schemeOfWork, recordOfWork } = body;

    if (!type || (!courseOutline && !schemeOfWork && !recordOfWork)) {
      return NextResponse.json({ error: 'Invalid document payload' }, { status: 400 });
    }

    const header = courseOutline?.header ?? schemeOfWork?.header ?? recordOfWork?.header;
    const docxBuffer = await buildTVETDocumentDocx(type, {
      courseOutline,
      schemeOfWork,
      recordOfWork,
    });

    const docTypeLabel =
      type === 'scheme_of_work'
        ? 'Scheme_of_Work'
        : type === 'record_of_work'
          ? 'Record_of_Work'
          : 'Course_Outline';
    const cleanUnitName = (header?.unitName || 'Unit').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${cleanUnitName}_${docTypeLabel}.docx`;

    return new NextResponse(docxBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('Error generating TVET Word export from payload:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Export failed' },
      { status: 500 },
    );
  }
}
