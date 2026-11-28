import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from '@react-pdf/renderer';

import { calculateKnecBookingFee, formatKes } from './fee-calculator';
import type { KnecBookingFormContext } from './types';

const styles = StyleSheet.create({
  page: {
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 22,
    fontSize: 8.8,
    fontFamily: 'Helvetica',
    color: '#0f172a',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  topSection: {
    flexDirection: 'column',
  },
  approvalsSection: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1.5,
    borderBottomColor: '#0f172a',
    paddingBottom: 6,
    marginBottom: 6,
  },
  logoGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    paddingRight: 10,
  },
  logo: {
    width: 44,
    height: 33,
    objectFit: 'contain',
  },
  titleCol: {
    flexDirection: 'column',
  },
  collegeName: {
    fontSize: 11.2,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    textTransform: 'uppercase',
  },
  tagline: {
    fontSize: 7.4,
    fontStyle: 'italic',
    color: '#475569',
    marginTop: 0.5,
  },
  officeName: {
    fontSize: 7.8,
    fontFamily: 'Helvetica-Bold',
    color: '#1e293b',
    marginTop: 1,
  },
  rightCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    borderLeftWidth: 0.8,
    borderLeftColor: '#cbd5e1',
    paddingLeft: 10,
  },
  seriesLabel: {
    fontSize: 7.2,
    color: '#475569',
    textTransform: 'uppercase',
  },
  seriesVal: {
    fontSize: 9.2,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    marginTop: 1,
  },
  refText: {
    fontSize: 7.2,
    color: '#334155',
    marginTop: 1.5,
  },
  formTitleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: 5,
  },
  formTitle: {
    fontSize: 10.2,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  particularsBox: {
    borderWidth: 0.9,
    borderColor: '#334155',
    borderRadius: 2,
    marginBottom: 6,
    backgroundColor: '#f8fafc',
  },
  pRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.7,
    borderBottomColor: '#cbd5e1',
  },
  pRowLast: {
    flexDirection: 'row',
  },
  pCellLeft: {
    flex: 1,
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    fontSize: 8.3,
    borderRightWidth: 0.7,
    borderRightColor: '#cbd5e1',
  },
  pCellRight: {
    flex: 1,
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    fontSize: 8.3,
  },
  bold: {
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  tableSection: {
    borderWidth: 0.9,
    borderColor: '#334155',
    borderRadius: 2,
    marginBottom: 5,
    overflow: 'hidden',
  },
  tableHeaderBar: {
    backgroundColor: '#e2e8f0',
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderBottomWidth: 0.8,
    borderBottomColor: '#334155',
  },
  tableHeaderText: {
    color: '#0f172a',
    fontSize: 8.3,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  tableHeadRow: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderBottomWidth: 0.8,
    borderBottomColor: '#475569',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.6,
    borderBottomColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  tableRowAlt: {
    flexDirection: 'row',
    borderBottomWidth: 0.6,
    borderBottomColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
  },
  tableFeeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f1f5f9',
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  feeBreakdownText: {
    fontSize: 7.6,
    color: '#334155',
  },
  feeTotalText: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  thSn: { width: '6%', paddingVertical: 3, paddingHorizontal: 4, textAlign: 'center', fontFamily: 'Helvetica-Bold', fontSize: 7.8, borderRightWidth: 0.6, borderRightColor: '#cbd5e1' },
  thMod: { width: '11%', paddingVertical: 3, paddingHorizontal: 4, fontFamily: 'Helvetica-Bold', fontSize: 7.8, borderRightWidth: 0.6, borderRightColor: '#cbd5e1' },
  thCode: { width: '14%', paddingVertical: 3, paddingHorizontal: 4, fontFamily: 'Helvetica-Bold', fontSize: 7.8, borderRightWidth: 0.6, borderRightColor: '#cbd5e1' },
  thName: { width: '57%', paddingVertical: 3, paddingHorizontal: 5, fontFamily: 'Helvetica-Bold', fontSize: 7.8, borderRightWidth: 0.6, borderRightColor: '#cbd5e1' },
  thType: { width: '12%', paddingVertical: 3, paddingHorizontal: 4, textAlign: 'center', fontFamily: 'Helvetica-Bold', fontSize: 7.8 },
  tdSn: { width: '6%', paddingVertical: 2.8, paddingHorizontal: 4, textAlign: 'center', fontSize: 7.8, borderRightWidth: 0.6, borderRightColor: '#cbd5e1' },
  tdMod: { width: '11%', paddingVertical: 2.8, paddingHorizontal: 4, fontSize: 7.8, fontFamily: 'Helvetica-Bold', borderRightWidth: 0.6, borderRightColor: '#cbd5e1' },
  tdCode: { width: '14%', paddingVertical: 2.8, paddingHorizontal: 4, fontSize: 7.8, fontFamily: 'Helvetica-Bold', borderRightWidth: 0.6, borderRightColor: '#cbd5e1' },
  tdName: { width: '57%', paddingVertical: 2.8, paddingHorizontal: 5, fontSize: 7.7, borderRightWidth: 0.6, borderRightColor: '#cbd5e1' },
  tdType: { width: '12%', paddingVertical: 2.8, paddingHorizontal: 4, textAlign: 'center', fontSize: 7.6, fontFamily: 'Helvetica-Bold' },
  cardBox: {
    borderWidth: 0.9,
    borderColor: '#334155',
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
  },
  cardTitleBar: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 6,
    paddingVertical: 2.8,
    borderBottomWidth: 0.8,
    borderBottomColor: '#475569',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitleText: {
    fontSize: 8.2,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  cardTitleHint: {
    fontSize: 7.6,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  cardRow: {
    flexDirection: 'row',
    paddingHorizontal: 6,
    gap: 12,
  },
  cellLeft: {
    flex: 1.6,
    borderBottomWidth: 0.75,
    borderBottomColor: '#64748b',
    paddingBottom: 2,
    fontSize: 7.9,
  },
  cellMid: {
    flex: 1.05,
    borderBottomWidth: 0.75,
    borderBottomColor: '#64748b',
    paddingBottom: 2,
    fontSize: 7.9,
  },
  cellRight: {
    flex: 1,
    borderBottomWidth: 0.75,
    borderBottomColor: '#64748b',
    paddingBottom: 2,
    fontSize: 7.9,
  },
  cellHalf: {
    flex: 1,
    borderBottomWidth: 0.75,
    borderBottomColor: '#64748b',
    paddingBottom: 2,
    fontSize: 7.9,
  },
  footerContainer: {
    marginTop: 4,
    borderTopWidth: 0.8,
    borderTopColor: '#cbd5e1',
    paddingTop: 3,
  },
  footerText: {
    textAlign: 'center',
    fontSize: 7.6,
    color: '#475569',
    fontStyle: 'italic',
  },
});

function ApprovalCardPdf({
  num,
  title,
  approverLabel,
  rowPaddingY,
  minLineHeight,
}: {
  num: number;
  title: string;
  approverLabel: string;
  rowPaddingY: number;
  minLineHeight: number;
}) {
  return (
    <View style={styles.cardBox} wrap={false}>
      <View style={styles.cardTitleBar}>
        <Text style={styles.cardTitleText}>{num}. {title}</Text>
      </View>
      <View style={[styles.cardRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY }]}>
        <View style={[styles.cellLeft, { minHeight: minLineHeight }]}>
          <Text style={styles.bold}>{approverLabel}</Text>
        </View>
        <View style={[styles.cellRight, { minHeight: minLineHeight }]}>
          <Text style={styles.bold}>Date:</Text>
        </View>
      </View>
      <View style={[styles.cardRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY + 1 }]}>
        <View style={[styles.cellLeft, { minHeight: minLineHeight }]}>
          <Text style={styles.bold}>Comment:</Text>
        </View>
        <View style={[styles.cellRight, { minHeight: minLineHeight }]}>
          <Text style={styles.bold}>Signature:</Text>
        </View>
      </View>
    </View>
  );
}

export function KnecBookingPdfDocument({
  context,
  logoDataUri,
}: {
  context: KnecBookingFormContext;
  logoDataUri?: string | null;
}) {
  const allPapers = context.modulesSummary.flatMap((mod) =>
    mod.papers.map((paper) => ({
      moduleCode: mod.moduleCode,
      ...paper,
    })),
  );

  const fee = calculateKnecBookingFee({
    programmeCode: context.student.programmeCode,
    papers: allPapers,
  });

  const count = allPapers.length;
  const rowPaddingY = count <= 7 ? 4.2 : 2.8;
  const minLineHeight = count <= 7 ? 14 : 11.5;

  return (
    <Document title={`${context.student.admissionNumber} KNEC Booking Clearance Form`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.topSection}>
          <View style={styles.header}>
            <View style={styles.logoGroup}>
              {logoDataUri ? (
                /* eslint-disable-next-line jsx-a11y/alt-text */
                <Image src={logoDataUri} style={styles.logo} />
              ) : null}
              <View style={styles.titleCol}>
                <Text style={styles.collegeName}>
                  Imperial College of Medical and Health Sciences
                </Text>
                <Text style={styles.tagline}>Committed to Professional Excellence</Text>
                <Text style={styles.officeName}>
                  OFFICE OF THE REGISTRAR · KNEC EXAMINATION BOOKING
                </Text>
              </View>
            </View>
            <View style={styles.rightCol}>
              <Text style={styles.seriesLabel}>Exam Series</Text>
              <Text style={styles.seriesVal}>{context.booking.seriesName}</Text>
              {context.booking.clearanceRef ? (
                <Text style={styles.refText}>Ref: {context.booking.clearanceRef}</Text>
              ) : null}
            </View>
          </View>

          <View style={styles.formTitleContainer}>
            <Text style={styles.formTitle}>KNEC EXAMINATION BOOKING &amp; CLEARANCE FORM</Text>
          </View>

          <View style={styles.particularsBox}>
            <View style={styles.pRow}>
              <View style={styles.pCellLeft}>
                <Text><Text style={styles.bold}>Student Name:</Text> {context.student.fullName}</Text>
              </View>
              <View style={styles.pCellRight}>
                <Text><Text style={styles.bold}>Admission No:</Text> {context.student.admissionNumber}</Text>
              </View>
            </View>
            <View style={styles.pRow}>
              <View style={styles.pCellLeft}>
                <Text><Text style={styles.bold}>KNEC Index No:</Text> {context.student.knecIndexNumber ?? 'To be assigned'}</Text>
              </View>
              <View style={styles.pCellRight}>
                <Text><Text style={styles.bold}>Exam Series:</Text> {context.booking.seriesName} ({context.booking.bookingType.toUpperCase()})</Text>
              </View>
            </View>
            <View style={styles.pRowLast}>
              <View style={styles.pCellLeft}>
                <Text><Text style={styles.bold}>Course Track:</Text> {context.student.programmeName}</Text>
              </View>
              <View style={styles.pCellRight}>
                <Text>
                  <Text style={styles.bold}>Department / Intake:</Text> {context.student.departmentName}
                  {context.student.cohortName ? ` · ${context.student.cohortName}` : ''}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.tableSection}>
            <View style={styles.tableHeaderBar}>
              <Text style={styles.tableHeaderText}>
                Registered KNEC Modules &amp; Examination Papers ({allPapers.length} Papers · {context.modulesSummary.map((m) => m.moduleCode).join(', ')})
              </Text>
            </View>
            <View style={styles.tableHeadRow}>
              <Text style={styles.thSn}>S/N</Text>
              <Text style={styles.thMod}>Module</Text>
              <Text style={styles.thCode}>Paper Code</Text>
              <Text style={styles.thName}>Paper Title</Text>
              <Text style={styles.thType}>Type</Text>
            </View>
            {allPapers.map((paper, idx) => (
              <View
                key={paper.paperCode}
                style={idx % 2 === 1 ? styles.tableRowAlt : styles.tableRow}
                wrap={false}
              >
                <Text style={styles.tdSn}>{idx + 1}</Text>
                <Text style={styles.tdMod}>{paper.moduleCode}</Text>
                <Text style={styles.tdCode}>{paper.paperCode}</Text>
                <Text style={styles.tdName}>{paper.paperName}</Text>
                <Text style={styles.tdType}>{paper.isResit ? 'RESIT' : 'NORMAL'}</Text>
              </View>
            ))}
            <View style={styles.tableFeeFooter}>
              <Text style={styles.feeBreakdownText}>
                Fee Schedule: {fee.summaryLabel}
              </Text>
              <Text style={styles.feeTotalText}>
                Advised Exam Fee: {formatKes(fee.totalFee)}
              </Text>
            </View>
          </View>
        </View>

        {/* 5 REQUIRED SIGNOFF CARDS: HOD (confirms fee), ACCOUNTS (left blank for office confirmation), REGISTRAR, PRINCIPAL, MD */}
        <View style={styles.approvalsSection}>
          <View style={styles.cardBox} wrap={false}>
            <View style={styles.cardTitleBar}>
              <Text style={styles.cardTitleText}>1. HOD APPROVAL</Text>
              <Text style={styles.cardTitleHint}>
                Advised KNEC Exam Fee: {formatKes(fee.totalFee)}
              </Text>
            </View>
            <View style={[styles.cardRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY }]}>
              <View style={[styles.cellLeft, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Confirmed / Approved by HOD:</Text>
              </View>
              <View style={[styles.cellMid, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Confirmed Fee: KShs</Text>
              </View>
              <View style={[styles.cellRight, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Date:</Text>
              </View>
            </View>
            <View style={[styles.cardRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY + 1 }]}>
              <View style={[styles.cellLeft, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Comment:</Text>
              </View>
              <View style={[styles.cellRight, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Signature:</Text>
              </View>
            </View>
          </View>

          <View style={styles.cardBox} wrap={false}>
            <View style={styles.cardTitleBar}>
              <Text style={styles.cardTitleText}>2. ACCOUNTS CLEARANCE (KNEC EXAM &amp; TUITION FEES)</Text>
            </View>
            <View style={[styles.cardRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY }]}>
              <View style={[styles.cellHalf, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>KNEC Exam Fee Paid: KShs</Text>
              </View>
              <View style={[styles.cellHalf, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Fee Balance: KShs</Text>
              </View>
            </View>
            <View style={[styles.cardRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY + 1 }]}>
              <View style={[styles.cellLeft, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Accounts Officer:</Text>
              </View>
              <View style={[styles.cellRight, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Signature:</Text>
              </View>
              <View style={[styles.cellRight, { minHeight: minLineHeight }]}>
                <Text style={styles.bold}>Date:</Text>
              </View>
            </View>
          </View>

          <ApprovalCardPdf
            num={3}
            title="REGISTRAR APPROVAL"
            approverLabel="REGISTRAR:"
            rowPaddingY={rowPaddingY}
            minLineHeight={minLineHeight}
          />
          <ApprovalCardPdf
            num={4}
            title="PRINCIPAL APPROVAL"
            approverLabel="PRINCIPAL:"
            rowPaddingY={rowPaddingY}
            minLineHeight={minLineHeight}
          />
          <ApprovalCardPdf
            num={5}
            title="MANAGING DIRECTOR APPROVAL"
            approverLabel="MANAGING DIRECTOR:"
            rowPaddingY={rowPaddingY}
            minLineHeight={minLineHeight}
          />
        </View>

        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>
            Ref: {context.booking.clearanceRef ?? 'ICMHS/KNEC'}  |  Present sequentially to HOD, Accounts, Registrar, Principal, and Managing Director.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

export async function buildStudentKnecBookingPdf(context: KnecBookingFormContext): Promise<Buffer> {
  let logoDataUri: string | null = null;
  try {
    const logoPath = path.join(process.cwd(), 'public', 'branding', 'icmhs-logo.png');
    const logoBuffer = await readFile(logoPath);
    logoDataUri = `data:image/png;base64,${logoBuffer.toString('base64')}`;
  } catch {
    logoDataUri = null;
  }

  return await renderToBuffer(
    <KnecBookingPdfDocument context={context} logoDataUri={logoDataUri} />,
  );
}
