import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  Document,
  Image,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from '@react-pdf/renderer';

import { formatKes } from './fee-calculator';
import { KNEC_FILING_NOTICE, deriveKnecFormViewModel } from './form-helpers';
import type { KnecBookingFormContext } from './types';

const PALETTE = {
  white: '#FFFFFF',
  surfaceSubtle: '#F9FAFB',
  surfaceTint: '#F3F4F6',
  surfaceHeader: '#E5E7EB',
  borderLight: '#4B5563',
  border: '#1F2937',
  borderStrong: '#000000',
  borderLine: '#1F2937',
  inkMuted: '#1F2937',
  inkSecondary: '#111827',
  inkBody: '#111827',
  inkPrimary: '#000000',
} as const;

const styles = StyleSheet.create({
  page: {
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 26,
    fontSize: 8.6,
    fontFamily: 'Helvetica',
    color: PALETTE.inkBody,
    backgroundColor: PALETTE.white,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  topSection: {
    flexDirection: 'column',
  },
  masthead: {
    alignItems: 'center',
    borderBottomWidth: 1.5,
    borderBottomColor: PALETTE.borderStrong,
    paddingBottom: 6,
    marginBottom: 7,
  },
  logo: {
    width: 42,
    height: 31,
    objectFit: 'contain',
    marginBottom: 3,
  },
  collegeName: {
    fontSize: 11.5,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  formTitle: {
    fontSize: 9.8,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    textAlign: 'center',
    marginTop: 2.5,
  },
  filingNotice: {
    fontSize: 6.8,
    fontStyle: 'italic',
    color: PALETTE.inkSecondary,
    textAlign: 'center',
    marginTop: 2.5,
    lineHeight: 1.25,
  },
  studentDetailsBlock: {
    marginBottom: 7,
    borderWidth: 1,
    borderColor: PALETTE.borderStrong,
    borderRadius: 2.5,
    overflow: 'hidden',
    backgroundColor: PALETTE.white,
  },
  studentDetailsHeader: {
    backgroundColor: PALETTE.surfaceHeader,
    borderBottomWidth: 0.9,
    borderBottomColor: PALETTE.borderStrong,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  sectionHeading: {
    fontSize: 7.7,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  studentDetailsBody: {
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 16,
    marginBottom: 5,
  },
  detailRowLast: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
  },
  detailLabel: {
    fontSize: 8.1,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkSecondary,
  },
  detailValue: {
    fontSize: 8.6,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
  },
  detailValueRegular: {
    fontSize: 8.5,
    color: PALETTE.inkBody,
  },
  detailUnderline: {
    flex: 1,
    borderBottomWidth: 0.85,
    borderBottomColor: PALETTE.borderLine,
    height: 10,
  },
  seriesStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PALETTE.surfaceTint,
    borderWidth: 1,
    borderColor: PALETTE.borderStrong,
    borderRadius: 2.5,
    paddingVertical: 4.5,
    paddingHorizontal: 8,
    marginBottom: 7,
    gap: 10,
  },
  seriesGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  seriesGroupLabel: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
  },
  checkBox: {
    width: 8.4,
    height: 8.4,
    borderWidth: 1,
    borderColor: PALETTE.borderStrong,
    borderRadius: 1.5,
    backgroundColor: PALETTE.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxChecked: {
    width: 8.4,
    height: 8.4,
    borderWidth: 1,
    borderColor: PALETTE.inkPrimary,
    borderRadius: 1.5,
    backgroundColor: PALETTE.inkPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLabel: {
    fontSize: 7.7,
    color: PALETTE.inkBody,
  },
  checkLabelBold: {
    fontSize: 7.7,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
  },
  tableBox: {
    borderWidth: 1.1,
    borderColor: PALETTE.borderStrong,
    borderRadius: 2.5,
    overflow: 'hidden',
    marginBottom: 7,
    backgroundColor: PALETTE.white,
  },
  tableTitleBar: {
    backgroundColor: PALETTE.surfaceHeader,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.borderStrong,
    paddingVertical: 3.8,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tableTitleText: {
    fontSize: 7.7,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  tableTitleSub: {
    fontSize: 7.3,
    color: PALETTE.inkPrimary,
    fontFamily: 'Helvetica-Bold',
  },
  tableHeadRow: {
    flexDirection: 'row',
    backgroundColor: PALETTE.surfaceTint,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.borderStrong,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.75,
    borderBottomColor: PALETTE.borderLight,
    backgroundColor: PALETTE.white,
  },
  tableRowAlt: {
    flexDirection: 'row',
    borderBottomWidth: 0.75,
    borderBottomColor: PALETTE.borderLight,
    backgroundColor: PALETTE.surfaceSubtle,
  },
  thSn: { width: '6%', paddingHorizontal: 4, textAlign: 'center', fontFamily: 'Helvetica-Bold', fontSize: 7.3, color: PALETTE.inkPrimary, borderRightWidth: 0.85, borderRightColor: PALETTE.border },
  thMod: { width: '11%', paddingHorizontal: 5, fontFamily: 'Helvetica-Bold', fontSize: 7.3, color: PALETTE.inkPrimary, borderRightWidth: 0.85, borderRightColor: PALETTE.border },
  thCode: { width: '14%', paddingHorizontal: 5, fontFamily: 'Helvetica-Bold', fontSize: 7.3, color: PALETTE.inkPrimary, borderRightWidth: 0.85, borderRightColor: PALETTE.border },
  thName: { width: '56%', paddingHorizontal: 6, fontFamily: 'Helvetica-Bold', fontSize: 7.3, color: PALETTE.inkPrimary, borderRightWidth: 0.85, borderRightColor: PALETTE.border },
  thType: { width: '13%', paddingHorizontal: 4, textAlign: 'center', fontFamily: 'Helvetica-Bold', fontSize: 7.3, color: PALETTE.inkPrimary },
  tdSn: { width: '6%', paddingHorizontal: 4, textAlign: 'center', fontSize: 7.7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkSecondary, borderRightWidth: 0.75, borderRightColor: PALETTE.borderLight },
  tdMod: { width: '11%', paddingHorizontal: 5, fontSize: 7.7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkBody, borderRightWidth: 0.75, borderRightColor: PALETTE.borderLight },
  tdCode: { width: '14%', paddingHorizontal: 5, fontSize: 7.7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary, borderRightWidth: 0.75, borderRightColor: PALETTE.borderLight },
  tdName: { width: '56%', paddingHorizontal: 6, fontSize: 7.7, color: PALETTE.inkBody, borderRightWidth: 0.75, borderRightColor: PALETTE.borderLight },
  tdType: { width: '13%', paddingHorizontal: 4, textAlign: 'center', fontSize: 7.3, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary },
  tableFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: PALETTE.surfaceHeader,
    paddingVertical: 4.5,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: PALETTE.borderStrong,
  },
  feeSummaryText: {
    fontSize: 7.3,
    color: PALETTE.inkSecondary,
  },
  feeTotalText: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
  },
  blankSlotGridRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.75,
    borderBottomColor: PALETTE.borderLight,
  },
  blankSlotGridRowLast: {
    flexDirection: 'row',
  },
  blankSlotCellLeft: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5.5,
    paddingHorizontal: 8,
    borderRightWidth: 0.9,
    borderRightColor: PALETTE.borderStrong,
    gap: 5,
  },
  blankSlotCellRight: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5.5,
    paddingHorizontal: 8,
    gap: 5,
  },
  slotNum: {
    width: 14,
    fontSize: 7.7,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
  },
  slotCodeBox: {
    width: 52,
    borderBottomWidth: 0.85,
    borderBottomColor: PALETTE.borderLine,
    height: 11,
  },
  slotTitleLine: {
    flex: 1,
    borderBottomWidth: 0.85,
    borderBottomColor: PALETTE.borderLine,
    height: 11,
  },
  approvalsSection: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: 5,
  },
  stageCard: {
    borderWidth: 1,
    borderColor: PALETTE.borderStrong,
    borderRadius: 2.5,
    backgroundColor: PALETTE.white,
    overflow: 'hidden',
  },
  stageHeader: {
    backgroundColor: PALETTE.surfaceHeader,
    borderBottomWidth: 0.9,
    borderBottomColor: PALETTE.borderStrong,
    paddingVertical: 3.2,
    paddingHorizontal: 7.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stageTitle: {
    fontSize: 7.8,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  stageHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stageBodyRow: {
    flexDirection: 'row',
    paddingHorizontal: 7.5,
    gap: 12,
  },
  lineField: {
    borderBottomWidth: 0.85,
    borderBottomColor: PALETTE.borderLine,
    justifyContent: 'flex-end',
    paddingBottom: 1.5,
  },
  lineFieldLabel: {
    fontSize: 7.4,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkSecondary,
  },
  footerContainer: {
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: PALETTE.borderStrong,
    paddingTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkSecondary,
  },
  footerTextItalic: {
    fontSize: 7,
    color: PALETTE.inkSecondary,
    fontStyle: 'italic',
  },
});

function PdfCheckbox({
  checked = false,
  label,
  bold = false,
}: {
  checked?: boolean;
  label: string;
  bold?: boolean;
}) {
  return (
    <View style={styles.checkItem}>
      <View style={checked ? styles.checkBoxChecked : styles.checkBox}>
        {checked ? (
          <Svg width={6} height={6} viewBox="0 0 10 10">
            <Path
              d="M1.8 5.2 L4.1 7.6 L8.4 2.5"
              stroke={PALETTE.white}
              strokeWidth={1.8}
              fill="none"
            />
          </Svg>
        ) : null}
      </View>
      <Text style={bold ? styles.checkLabelBold : styles.checkLabel}>{label}</Text>
    </View>
  );
}

function SimpleApprovalStagePdf({
  step,
  title,
  rowPaddingY,
  lineHeight,
}: {
  step: number;
  title: string;
  rowPaddingY: number;
  lineHeight: number;
}) {
  return (
    <View style={styles.stageCard} wrap={false}>
      <View style={styles.stageHeader}>
        <Text style={styles.stageTitle}>
          {step}. {title}
        </Text>
        <View style={styles.stageHeaderRight}>
          <PdfCheckbox label="Approved" />
          <PdfCheckbox label="Not Approved" />
        </View>
      </View>
      <View style={[styles.stageBodyRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY + 1 }]}>
        <View style={[styles.lineField, { flex: 1.9, minHeight: lineHeight }]}>
          <Text style={styles.lineFieldLabel}>Comments:</Text>
        </View>
        <View style={[styles.lineField, { flex: 1.05, minHeight: lineHeight }]}>
          <Text style={styles.lineFieldLabel}>Signature:</Text>
        </View>
        <View style={[styles.lineField, { flex: 0.65, minHeight: lineHeight }]}>
          <Text style={styles.lineFieldLabel}>Date:</Text>
        </View>
      </View>
    </View>
  );
}

export function KnecBookingPdfDocument({
  context,
  logoDataUri,
}: {
  context?: KnecBookingFormContext | null;
  logoDataUri?: string | null;
}) {
  const vm = deriveKnecFormViewModel(context);
  const count = vm.allPapers.length;
  const compact = count > 7;
  const cellPy = compact ? 2.2 : 3.2;
  const rowPaddingY = compact ? 3.2 : 4.8;
  const lineHeight = compact ? 12 : 15;

  const refLabel = vm.clearanceRef ?? 'ICMHS / KNEC / ________';
  const docTitle = context
    ? `${context.student.admissionNumber} KNEC Examination Registration Form`
    : 'ICMHS KNEC Examination Registration Form';

  return (
    <Document title={docTitle}>
      <Page size="A4" style={styles.page}>
        <View style={styles.topSection}>
          {/* CLEAN MASTHEAD */}
          <View style={styles.masthead}>
            {logoDataUri ? (
              /* eslint-disable-next-line jsx-a11y/alt-text */
              <Image src={logoDataUri} style={styles.logo} />
            ) : null}
            <Text style={styles.collegeName}>
              Imperial College of Medical and Health Sciences
            </Text>
            <Text style={styles.formTitle}>KNEC Examination Registration Form</Text>
            <Text style={styles.filingNotice}>({KNEC_FILING_NOTICE})</Text>
          </View>

          {/* STUDENT DETAILS */}
          <View style={styles.studentDetailsBlock}>
            <View style={styles.studentDetailsHeader}>
              <Text style={styles.sectionHeading}>Student Details</Text>
            </View>
            <View style={styles.studentDetailsBody}>
              <View style={styles.detailRow}>
                <View style={[styles.detailItem, { flex: 1.6 }]}>
                  <Text style={styles.detailLabel}>Student Name:</Text>
                  {context ? (
                    <Text style={styles.detailValue}>{context.student.fullName}</Text>
                  ) : (
                    <View style={styles.detailUnderline} />
                  )}
                </View>
                <View style={[styles.detailItem, { flex: 1 }]}>
                  <Text style={styles.detailLabel}>Admission No:</Text>
                  {context ? (
                    <Text style={styles.detailValue}>{context.student.admissionNumber}</Text>
                  ) : (
                    <View style={styles.detailUnderline} />
                  )}
                </View>
              </View>
              <View style={styles.detailRowLast}>
                <View style={[styles.detailItem, { flex: 1.6 }]}>
                  <Text style={styles.detailLabel}>Course:</Text>
                  {context ? (
                    <Text style={styles.detailValueRegular}>{context.student.programmeName}</Text>
                  ) : (
                    <View style={styles.detailUnderline} />
                  )}
                </View>
                <View style={[styles.detailItem, { flex: 0.65 }]}>
                  <Text style={styles.detailLabel}>Date:</Text>
                  {vm.applicationDateLabel ? (
                    <Text style={styles.detailValueRegular}>{vm.applicationDateLabel}</Text>
                  ) : (
                    <View style={styles.detailUnderline} />
                  )}
                </View>
                <View style={[styles.detailItem, { flex: 0.8 }]}>
                  <Text style={styles.detailLabel}>Sign:</Text>
                  <View style={styles.detailUnderline} />
                </View>
              </View>
            </View>
          </View>

          {/* KNEC SERIES & MODULE STRIP */}
          <View style={styles.seriesStrip}>
            <View style={styles.seriesGroup}>
              <Text style={styles.seriesGroupLabel}>Series:</Text>
              <PdfCheckbox
                checked={vm.seriesWindow === 'mar_apr'}
                label={`Mar/Apr ${vm.seriesWindow === 'mar_apr' && vm.seriesYear ? vm.seriesYear : '202__'}`}
                bold={vm.seriesWindow === 'mar_apr'}
              />
              <PdfCheckbox
                checked={vm.seriesWindow === 'jul_aug'}
                label={`Jul/Aug ${vm.seriesWindow === 'jul_aug' && vm.seriesYear ? vm.seriesYear : '202__'}`}
                bold={vm.seriesWindow === 'jul_aug'}
              />
              <PdfCheckbox
                checked={vm.seriesWindow === 'nov_dec'}
                label={`Nov/Dec ${vm.seriesWindow === 'nov_dec' && vm.seriesYear ? vm.seriesYear : '202__'}`}
                bold={vm.seriesWindow === 'nov_dec'}
              />
            </View>

            <View style={styles.seriesGroup}>
              <Text style={styles.seriesGroupLabel}>Module:</Text>
              <PdfCheckbox
                checked={vm.selectedModules.includes(1)}
                label="I"
                bold={vm.selectedModules.includes(1)}
              />
              <PdfCheckbox
                checked={vm.selectedModules.includes(2)}
                label="II"
                bold={vm.selectedModules.includes(2)}
              />
              <PdfCheckbox
                checked={vm.selectedModules.includes(3)}
                label="III"
                bold={vm.selectedModules.includes(3)}
              />
            </View>

            <View style={styles.seriesGroup}>
              <PdfCheckbox
                checked={vm.sittingType === 'resit' || vm.sittingType === 'mixed'}
                label="Reassessment"
                bold={vm.sittingType === 'resit' || vm.sittingType === 'mixed'}
              />
            </View>
          </View>

          {/* KNEC EXAMINATION PAPERS REGISTERING */}
          <View style={styles.tableBox}>
            <View style={styles.tableTitleBar}>
              <Text style={styles.tableTitleText}>KNEC Examination Papers Registering</Text>
              <Text style={styles.tableTitleSub}>
                {vm.isBlank
                  ? '1–8 Papers'
                  : `${vm.allPapers.length} Paper${vm.allPapers.length === 1 ? '' : 's'} · ${vm.moduleCodesLabel}`}
              </Text>
            </View>

            {vm.isBlank ? (
              <>
                <View style={styles.tableHeadRow}>
                  <View
                    style={{
                      width: '50%',
                      flexDirection: 'row',
                      paddingVertical: 2.8,
                      paddingHorizontal: 8,
                      gap: 5,
                      borderRightWidth: 0.9,
                      borderRightColor: PALETTE.borderStrong,
                    }}
                  >
                    <Text style={{ width: 14, fontSize: 7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary }}>#</Text>
                    <Text style={{ width: 52, fontSize: 7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary }}>Code</Text>
                    <Text style={{ flex: 1, fontSize: 7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary }}>KNEC Paper / Unit Title</Text>
                  </View>
                  <View
                    style={{
                      width: '50%',
                      flexDirection: 'row',
                      paddingVertical: 2.8,
                      paddingHorizontal: 8,
                      gap: 5,
                    }}
                  >
                    <Text style={{ width: 14, fontSize: 7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary }}>#</Text>
                    <Text style={{ width: 52, fontSize: 7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary }}>Code</Text>
                    <Text style={{ flex: 1, fontSize: 7, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary }}>KNEC Paper / Unit Title</Text>
                  </View>
                </View>
                {[0, 1, 2, 3].map((rowIdx) => {
                  const leftNum = rowIdx + 1;
                  const rightNum = rowIdx + 5;
                  const isLast = rowIdx === 3;
                  return (
                    <View
                      key={rowIdx}
                      style={isLast ? styles.blankSlotGridRowLast : styles.blankSlotGridRow}
                    >
                      <View style={styles.blankSlotCellLeft}>
                        <Text style={styles.slotNum}>{leftNum}.</Text>
                        <View style={styles.slotCodeBox} />
                        <View style={styles.slotTitleLine} />
                      </View>
                      <View style={styles.blankSlotCellRight}>
                        <Text style={styles.slotNum}>{rightNum}.</Text>
                        <View style={styles.slotCodeBox} />
                        <View style={styles.slotTitleLine} />
                      </View>
                    </View>
                  );
                })}
                <View style={[styles.tableFooterBar, { justifyContent: 'space-between' }]}>
                  <Text style={styles.feeSummaryText}>
                    Enter KNEC Paper Code (e.g. 1905/101) and Paper Title
                  </Text>
                  <Text style={styles.feeTotalText}>Advised Exam Fee: KES ____________</Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.tableHeadRow}>
                  <Text style={[styles.thSn, { paddingVertical: cellPy }]}>S/N</Text>
                  <Text style={[styles.thMod, { paddingVertical: cellPy }]}>Module</Text>
                  <Text style={[styles.thCode, { paddingVertical: cellPy }]}>Paper Code</Text>
                  <Text style={[styles.thName, { paddingVertical: cellPy }]}>Paper Title</Text>
                  <Text style={[styles.thType, { paddingVertical: cellPy }]}>Type</Text>
                </View>
                {vm.allPapers.map((paper, idx) => (
                  <View
                    key={paper.paperCode}
                    style={[
                      idx % 2 === 1 ? styles.tableRowAlt : styles.tableRow,
                      idx === vm.allPapers.length - 1 ? { borderBottomWidth: 0 } : {},
                    ]}
                    wrap={false}
                  >
                    <Text style={[styles.tdSn, { paddingVertical: cellPy }]}>{idx + 1}</Text>
                    <Text style={[styles.tdMod, { paddingVertical: cellPy }]}>{paper.moduleCode}</Text>
                    <Text style={[styles.tdCode, { paddingVertical: cellPy }]}>{paper.paperCode}</Text>
                    <Text style={[styles.tdName, { paddingVertical: cellPy }]}>{paper.paperName}</Text>
                    <Text style={[styles.tdType, { paddingVertical: cellPy }]}>
                      {paper.isResit ? 'RESIT' : 'NORMAL'}
                    </Text>
                  </View>
                ))}
                {vm.fee ? (
                  <View style={styles.tableFooterBar}>
                    <Text style={styles.feeTotalText}>
                      Advised Exam Fee: {formatKes(vm.fee.totalFee)}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </View>
        </View>

        {/* OFFICIAL CLEARANCE & APPROVALS */}
        <View style={styles.approvalsSection}>
          {/* 1. HEAD OF DEPARTMENT */}
          <View style={styles.stageCard} wrap={false}>
            <View style={styles.stageHeader}>
              <Text style={styles.stageTitle}>1. Head of Department</Text>
              <View style={styles.stageHeaderRight}>
                <Text style={styles.checkLabelBold}>POE Complete:</Text>
                <PdfCheckbox label="YES" />
                <PdfCheckbox label="NO" />
                <Text style={styles.checkLabelBold}>
                  {vm.fee ? `Advised: ${formatKes(vm.fee.totalFee)}` : 'Advised: KES ________'}
                </Text>
              </View>
            </View>
            <View style={[styles.stageBodyRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY }]}>
              <View style={[styles.lineField, { flex: 1, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Comments (Course Status):</Text>
              </View>
            </View>
            <View style={[styles.stageBodyRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY + 1 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2 }}>
                <PdfCheckbox label="Approved" />
                <PdfCheckbox label="Not Approved" />
              </View>
              <View style={[styles.lineField, { flex: 1.05, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Confirmed Fee: KES</Text>
              </View>
              <View style={[styles.lineField, { flex: 1, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Sign:</Text>
              </View>
              <View style={[styles.lineField, { flex: 0.7, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Date:</Text>
              </View>
            </View>
          </View>

          {/* 2. ACCOUNTS */}
          <View style={styles.stageCard} wrap={false}>
            <View style={styles.stageHeader}>
              <Text style={styles.stageTitle}>2. Accounts Office</Text>
              <View style={styles.stageHeaderRight}>
                <PdfCheckbox label="Cleared" />
                <PdfCheckbox label="Not Cleared" />
              </View>
            </View>
            <View style={[styles.stageBodyRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY }]}>
              <View style={[styles.lineField, { flex: 1, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>KNEC Exam Fee Paid: KES</Text>
              </View>
              <View style={[styles.lineField, { flex: 1, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Fee Balance: KES</Text>
              </View>
            </View>
            <View style={[styles.stageBodyRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY + 1 }]}>
              <View style={[styles.lineField, { flex: 1.35, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Accounts Officer:</Text>
              </View>
              <View style={[styles.lineField, { flex: 1, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Signature:</Text>
              </View>
              <View style={[styles.lineField, { flex: 0.7, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Date:</Text>
              </View>
            </View>
          </View>

          {/* 3. REGISTRAR */}
          <SimpleApprovalStagePdf
            step={3}
            title="Registrar"
            rowPaddingY={rowPaddingY}
            lineHeight={lineHeight}
          />

          {/* 4. PRINCIPAL */}
          <SimpleApprovalStagePdf
            step={4}
            title="Principal"
            rowPaddingY={rowPaddingY}
            lineHeight={lineHeight}
          />

          {/* 5. MANAGING DIRECTOR */}
          <SimpleApprovalStagePdf
            step={5}
            title="Managing Director"
            rowPaddingY={rowPaddingY}
            lineHeight={lineHeight}
          />
        </View>

        {/* FOOTER */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>Ref: {refLabel}</Text>
          <Text style={styles.footerTextItalic}>
            Approved copy must be filed at the Registrar&apos;s Office.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

async function loadIcmhsLogoDataUri(): Promise<string | null> {
  try {
    const logoPath = path.join(process.cwd(), 'public', 'branding', 'icmhs-logo.png');
    const logoBuffer = await readFile(logoPath);
    return `data:image/png;base64,${logoBuffer.toString('base64')}`;
  } catch {
    return null;
  }
}

export async function buildStudentKnecBookingPdf(context: KnecBookingFormContext): Promise<Buffer> {
  const logoDataUri = await loadIcmhsLogoDataUri();
  return await renderToBuffer(
    <KnecBookingPdfDocument context={context} logoDataUri={logoDataUri} />,
  );
}

export async function buildBlankKnecRegistrationPdf(): Promise<Buffer> {
  const logoDataUri = await loadIcmhsLogoDataUri();
  return await renderToBuffer(
    <KnecBookingPdfDocument context={null} logoDataUri={logoDataUri} />,
  );
}
