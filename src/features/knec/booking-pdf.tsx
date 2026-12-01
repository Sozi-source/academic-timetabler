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
  surfaceSubtle: '#FAFAFA',
  surfaceTint: '#F9FAFB',
  surfaceHeader: '#F3F4F6',
  borderLight: '#E5E7EB',
  border: '#D1D5DB',
  borderLine: '#9CA3AF',
  inkMuted: '#6B7280',
  inkSecondary: '#4B5563',
  inkBody: '#1F2937',
  inkPrimary: '#111827',
} as const;

const styles = StyleSheet.create({
  page: {
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 24,
    fontSize: 8.4,
    fontFamily: 'Helvetica',
    color: PALETTE.inkBody,
    backgroundColor: PALETTE.white,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  topSection: {
    flexDirection: 'column',
  },
  mastheadTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  mastheadSideLeft: {
    width: '32%',
    alignItems: 'flex-start',
  },
  mastheadCenter: {
    width: '36%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mastheadSideRight: {
    width: '32%',
    alignItems: 'flex-end',
  },
  logo: {
    width: 42,
    height: 31,
    objectFit: 'contain',
  },
  officePill: {
    fontSize: 6.5,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  officeSub: {
    fontSize: 6.5,
    color: PALETTE.inkMuted,
    marginTop: 1.5,
  },
  metaBox: {
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.surfaceTint,
    borderRadius: 2.5,
    paddingVertical: 3.5,
    paddingHorizontal: 7,
    alignItems: 'flex-end',
  },
  metaLabel: {
    fontSize: 6.1,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  metaValue: {
    fontSize: 8.1,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    marginTop: 1,
  },
  metaRef: {
    fontSize: 6.6,
    color: PALETTE.inkSecondary,
    marginTop: 1.5,
  },
  institutionBlock: {
    alignItems: 'center',
    borderBottomWidth: 1.4,
    borderBottomColor: PALETTE.inkPrimary,
    paddingBottom: 5,
    marginBottom: 3,
  },
  collegeName: {
    fontSize: 11.4,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 6.8,
    fontStyle: 'italic',
    color: PALETTE.inkMuted,
    marginTop: 1,
  },
  titleBand: {
    backgroundColor: PALETTE.surfaceHeader,
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    borderRadius: 2.5,
    paddingVertical: 4,
    paddingHorizontal: 10,
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 3,
  },
  formTitle: {
    fontSize: 9.4,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    textAlign: 'center',
  },
  filingNotice: {
    fontSize: 6.55,
    fontStyle: 'italic',
    color: PALETTE.inkSecondary,
    textAlign: 'center',
    marginBottom: 6,
    paddingHorizontal: 2,
    lineHeight: 1.25,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  sectionHeading: {
    fontSize: 7.4,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionCaption: {
    fontSize: 6.6,
    color: PALETTE.inkMuted,
    fontStyle: 'italic',
  },
  panelBox: {
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    borderRadius: 2.5,
    backgroundColor: PALETTE.white,
    marginBottom: 6,
    overflow: 'hidden',
  },
  gridRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.6,
    borderBottomColor: PALETTE.borderLight,
  },
  gridRowLast: {
    flexDirection: 'row',
  },
  fieldCell: {
    paddingVertical: 3.5,
    paddingHorizontal: 7,
    borderRightWidth: 0.6,
    borderRightColor: PALETTE.borderLight,
    justifyContent: 'space-between',
  },
  fieldCellLast: {
    paddingVertical: 3.5,
    paddingHorizontal: 7,
    justifyContent: 'space-between',
  },
  microLabel: {
    fontSize: 6.1,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  fieldValue: {
    fontSize: 8.3,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
  },
  fieldValueRegular: {
    fontSize: 8.2,
    color: PALETTE.inkBody,
  },
  fieldBlankLine: {
    borderBottomWidth: 0.65,
    borderBottomColor: PALETTE.borderLine,
    height: 11,
    marginTop: 1,
  },
  inlineChecksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 1,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  checkBox: {
    width: 8.5,
    height: 8.5,
    borderWidth: 0.8,
    borderColor: PALETTE.inkSecondary,
    borderRadius: 1.5,
    backgroundColor: PALETTE.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxChecked: {
    width: 8.5,
    height: 8.5,
    borderWidth: 0.8,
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
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    borderRadius: 2.5,
    overflow: 'hidden',
    marginBottom: 6,
    backgroundColor: PALETTE.white,
  },
  tableTitleBar: {
    backgroundColor: PALETTE.surfaceHeader,
    borderBottomWidth: 0.75,
    borderBottomColor: PALETTE.border,
    paddingVertical: 3.5,
    paddingHorizontal: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tableTitleText: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  tableTitleSub: {
    fontSize: 7.1,
    color: PALETTE.inkSecondary,
    fontFamily: 'Helvetica-Bold',
  },
  tableHeadRow: {
    flexDirection: 'row',
    backgroundColor: PALETTE.surfaceTint,
    borderBottomWidth: 0.75,
    borderBottomColor: PALETTE.border,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.55,
    borderBottomColor: PALETTE.borderLight,
    backgroundColor: PALETTE.white,
  },
  tableRowAlt: {
    flexDirection: 'row',
    borderBottomWidth: 0.55,
    borderBottomColor: PALETTE.borderLight,
    backgroundColor: PALETTE.surfaceSubtle,
  },
  thSn: { width: '6%', paddingHorizontal: 4, textAlign: 'center', fontFamily: 'Helvetica-Bold', fontSize: 7.2, color: PALETTE.inkSecondary, borderRightWidth: 0.55, borderRightColor: PALETTE.borderLight },
  thMod: { width: '11%', paddingHorizontal: 5, fontFamily: 'Helvetica-Bold', fontSize: 7.2, color: PALETTE.inkSecondary, borderRightWidth: 0.55, borderRightColor: PALETTE.borderLight },
  thCode: { width: '14%', paddingHorizontal: 5, fontFamily: 'Helvetica-Bold', fontSize: 7.2, color: PALETTE.inkSecondary, borderRightWidth: 0.55, borderRightColor: PALETTE.borderLight },
  thName: { width: '56%', paddingHorizontal: 6, fontFamily: 'Helvetica-Bold', fontSize: 7.2, color: PALETTE.inkSecondary, borderRightWidth: 0.55, borderRightColor: PALETTE.borderLight },
  thType: { width: '13%', paddingHorizontal: 4, textAlign: 'center', fontFamily: 'Helvetica-Bold', fontSize: 7.2, color: PALETTE.inkSecondary },
  tdSn: { width: '6%', paddingHorizontal: 4, textAlign: 'center', fontSize: 7.6, color: PALETTE.inkMuted, borderRightWidth: 0.55, borderRightColor: PALETTE.borderLight },
  tdMod: { width: '11%', paddingHorizontal: 5, fontSize: 7.6, fontFamily: 'Helvetica-Bold', color: PALETTE.inkBody, borderRightWidth: 0.55, borderRightColor: PALETTE.borderLight },
  tdCode: { width: '14%', paddingHorizontal: 5, fontSize: 7.6, fontFamily: 'Helvetica-Bold', color: PALETTE.inkPrimary, borderRightWidth: 0.55, borderRightColor: PALETTE.borderLight },
  tdName: { width: '56%', paddingHorizontal: 6, fontSize: 7.6, color: PALETTE.inkBody, borderRightWidth: 0.55, borderRightColor: PALETTE.borderLight },
  tdType: { width: '13%', paddingHorizontal: 4, textAlign: 'center', fontSize: 7.2, fontFamily: 'Helvetica-Bold', color: PALETTE.inkSecondary },
  tableFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PALETTE.surfaceHeader,
    paddingVertical: 4,
    paddingHorizontal: 7,
    borderTopWidth: 0.6,
    borderTopColor: PALETTE.border,
  },
  feeSummaryText: {
    fontSize: 7.3,
    color: PALETTE.inkSecondary,
  },
  feeTotalText: {
    fontSize: 8.3,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkPrimary,
  },
  blankSlotGridRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.55,
    borderBottomColor: PALETTE.borderLight,
  },
  blankSlotGridRowLast: {
    flexDirection: 'row',
  },
  blankSlotCellLeft: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 7,
    borderRightWidth: 0.6,
    borderRightColor: PALETTE.border,
    gap: 5,
  },
  blankSlotCellRight: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 7,
    gap: 5,
  },
  slotNum: {
    width: 14,
    fontSize: 7.6,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkSecondary,
  },
  slotCodeBox: {
    width: 52,
    borderBottomWidth: 0.6,
    borderBottomColor: PALETTE.borderLine,
    height: 11,
  },
  slotTitleLine: {
    flex: 1,
    borderBottomWidth: 0.6,
    borderBottomColor: PALETTE.borderLine,
    height: 11,
  },
  approvalsSection: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: 4.5,
  },
  stageCard: {
    borderWidth: 0.75,
    borderColor: PALETTE.border,
    borderRadius: 2.5,
    backgroundColor: PALETTE.white,
    overflow: 'hidden',
  },
  stageHeader: {
    backgroundColor: PALETTE.surfaceTint,
    borderBottomWidth: 0.6,
    borderBottomColor: PALETTE.borderLight,
    paddingVertical: 2.8,
    paddingHorizontal: 6.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stageHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepBadge: {
    backgroundColor: PALETTE.inkBody,
    borderRadius: 1.5,
    paddingVertical: 1,
    paddingHorizontal: 4,
  },
  stepBadgeText: {
    fontSize: 6.6,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.white,
    letterSpacing: 0.4,
  },
  stageTitle: {
    fontSize: 7.6,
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
    paddingHorizontal: 7,
    gap: 10,
  },
  lineField: {
    borderBottomWidth: 0.65,
    borderBottomColor: PALETTE.borderLine,
    justifyContent: 'flex-end',
    paddingBottom: 1.5,
  },
  lineFieldLabel: {
    fontSize: 7.3,
    fontFamily: 'Helvetica-Bold',
    color: PALETTE.inkSecondary,
  },
  footerContainer: {
    marginTop: 5,
    borderTopWidth: 0.7,
    borderTopColor: PALETTE.border,
    paddingTop: 3.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 6.8,
    color: PALETTE.inkMuted,
  },
  footerTextItalic: {
    fontSize: 6.8,
    color: PALETTE.inkMuted,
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
  step: string;
  title: string;
  rowPaddingY: number;
  lineHeight: number;
}) {
  return (
    <View style={styles.stageCard} wrap={false}>
      <View style={styles.stageHeader}>
        <View style={styles.stageHeaderLeft}>
          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeText}>{step}</Text>
          </View>
          <Text style={styles.stageTitle}>{title}</Text>
        </View>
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
  const cellPy = compact ? 2.1 : 3.0;
  const rowPaddingY = compact ? 2.8 : 4.2;
  const lineHeight = compact ? 11.5 : 14;

  const seriesLabel = vm.seriesName ?? 'Mar/Apr · Jul/Aug · Nov/Dec';
  const refLabel = vm.clearanceRef ?? 'ICMHS / KNEC / ________';
  const docTitle = context
    ? `${context.student.admissionNumber} KNEC Examination Registration Form`
    : 'ICMHS KNEC Examination Registration Form';

  return (
    <Document title={docTitle}>
      <Page size="A4" style={styles.page}>
        <View style={styles.topSection}>
          {/* MASTHEAD */}
          <View style={styles.mastheadTopRow}>
            <View style={styles.mastheadSideLeft}>
              <Text style={styles.officePill}>Office of the Registrar</Text>
              <Text style={styles.officeSub}>KNEC Examination Desk</Text>
            </View>
            <View style={styles.mastheadCenter}>
              {logoDataUri ? (
                /* eslint-disable-next-line jsx-a11y/alt-text */
                <Image src={logoDataUri} style={styles.logo} />
              ) : null}
            </View>
            <View style={styles.mastheadSideRight}>
              <View style={styles.metaBox}>
                <Text style={styles.metaLabel}>KNEC Exam Series</Text>
                <Text style={styles.metaValue}>{seriesLabel}</Text>
                <Text style={styles.metaRef}>Ref: {refLabel}</Text>
              </View>
            </View>
          </View>

          <View style={styles.institutionBlock}>
            <Text style={styles.collegeName}>
              Imperial College of Medical and Health Sciences
            </Text>
            <Text style={styles.tagline}>Committed to Professional Excellence</Text>
          </View>

          <View style={styles.titleBand}>
            <Text style={styles.formTitle}>
              KNEC Examination Registration &amp; Clearance Form
            </Text>
          </View>
          <Text style={styles.filingNotice}>({KNEC_FILING_NOTICE})</Text>

          {/* SECTION A: STUDENT DETAILS */}
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionHeading}>A. Student Details</Text>
            <Text style={styles.sectionCaption}>Surname, First Name, Other Names</Text>
          </View>
          <View style={styles.panelBox}>
            <View style={styles.gridRow}>
              <View style={[styles.fieldCell, { width: '64%' }]}>
                <Text style={styles.microLabel}>Candidate Name</Text>
                {context ? (
                  <Text style={styles.fieldValue}>{context.student.fullName}</Text>
                ) : (
                  <View style={styles.fieldBlankLine} />
                )}
              </View>
              <View style={[styles.fieldCellLast, { width: '36%' }]}>
                <Text style={styles.microLabel}>Department / Intake</Text>
                {context ? (
                  <Text style={styles.fieldValueRegular}>
                    {context.student.departmentName}
                    {context.student.cohortName ? ` · ${context.student.cohortName}` : ''}
                  </Text>
                ) : (
                  <View style={styles.fieldBlankLine} />
                )}
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={[styles.fieldCell, { width: '36%' }]}>
                <Text style={styles.microLabel}>Admission Number</Text>
                {context ? (
                  <Text style={styles.fieldValue}>{context.student.admissionNumber}</Text>
                ) : (
                  <View style={styles.fieldBlankLine} />
                )}
              </View>
              <View style={[styles.fieldCell, { width: '34%' }]}>
                <Text style={styles.microLabel}>KNEC Index Number</Text>
                {context ? (
                  <Text style={styles.fieldValueRegular}>
                    {context.student.knecIndexNumber ?? 'To be assigned'}
                  </Text>
                ) : (
                  <View style={styles.fieldBlankLine} />
                )}
              </View>
              <View style={[styles.fieldCellLast, { width: '30%' }]}>
                <Text style={styles.microLabel}>Date of Application</Text>
                {vm.applicationDateLabel ? (
                  <Text style={styles.fieldValueRegular}>{vm.applicationDateLabel}</Text>
                ) : (
                  <View style={styles.fieldBlankLine} />
                )}
              </View>
            </View>

            <View style={styles.gridRowLast}>
              <View style={[styles.fieldCell, { width: '64%' }]}>
                <Text style={styles.microLabel}>Course / Programme Track</Text>
                {context ? (
                  <Text style={styles.fieldValueRegular}>{context.student.programmeName}</Text>
                ) : (
                  <View style={styles.fieldBlankLine} />
                )}
              </View>
              <View style={[styles.fieldCellLast, { width: '36%' }]}>
                <Text style={styles.microLabel}>Candidate Signature</Text>
                <View style={styles.fieldBlankLine} />
              </View>
            </View>
          </View>

          {/* SECTION B: KNEC EXAMINATION SERIES & MODULE */}
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionHeading}>B. Examination Series &amp; KNEC Module</Text>
            <Text style={styles.sectionCaption}>Modular Registration Only</Text>
          </View>
          <View style={styles.panelBox}>
            <View style={styles.gridRow}>
              <View style={[styles.fieldCellLast, { width: '100%' }]}>
                <Text style={styles.microLabel}>Examination Series</Text>
                <View style={styles.inlineChecksRow}>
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
              </View>
            </View>

            <View style={styles.gridRowLast}>
              <View style={[styles.fieldCell, { width: '54%' }]}>
                <Text style={styles.microLabel}>
                  KNEC Module {vm.moduleCodesLabel ? `(${vm.moduleCodesLabel})` : ''}
                </Text>
                <View style={styles.inlineChecksRow}>
                  <PdfCheckbox
                    checked={vm.selectedModules.includes(1)}
                    label="Module I"
                    bold={vm.selectedModules.includes(1)}
                  />
                  <PdfCheckbox
                    checked={vm.selectedModules.includes(2)}
                    label="Module II"
                    bold={vm.selectedModules.includes(2)}
                  />
                  <PdfCheckbox
                    checked={vm.selectedModules.includes(3)}
                    label="Module III"
                    bold={vm.selectedModules.includes(3)}
                  />
                </View>
              </View>
              <View style={[styles.fieldCellLast, { width: '46%' }]}>
                <Text style={styles.microLabel}>Sitting Category</Text>
                <View style={styles.inlineChecksRow}>
                  <PdfCheckbox
                    checked={vm.sittingType === 'normal' || vm.sittingType === 'mixed'}
                    label="Normal Sitting"
                    bold={vm.sittingType === 'normal'}
                  />
                  <PdfCheckbox
                    checked={vm.sittingType === 'resit' || vm.sittingType === 'mixed'}
                    label="Reassessment (Resit)"
                    bold={vm.sittingType === 'resit' || vm.sittingType === 'mixed'}
                  />
                </View>
              </View>
            </View>
          </View>

          {/* SECTION C: KNEC EXAMINATION PAPERS REGISTERING */}
          <View style={styles.tableBox}>
            <View style={styles.tableTitleBar}>
              <Text style={styles.tableTitleText}>
                C. KNEC Examination Papers Registering
              </Text>
              <Text style={styles.tableTitleSub}>
                {vm.isBlank
                  ? 'List Paper Codes & Titles (1–8)'
                  : `${vm.allPapers.length} Paper${vm.allPapers.length === 1 ? '' : 's'} · ${vm.moduleCodesLabel}`}
              </Text>
            </View>

            {vm.isBlank ? (
              <>
                <View style={styles.tableHeadRow}>
                  <View style={{ width: '50%', flexDirection: 'row', paddingVertical: 2.5, paddingHorizontal: 7, gap: 5, borderRightWidth: 0.6, borderRightColor: PALETTE.border }}>
                    <Text style={{ width: 14, fontSize: 6.8, fontFamily: 'Helvetica-Bold', color: PALETTE.inkSecondary }}>#</Text>
                    <Text style={{ width: 52, fontSize: 6.8, fontFamily: 'Helvetica-Bold', color: PALETTE.inkSecondary }}>Code</Text>
                    <Text style={{ flex: 1, fontSize: 6.8, fontFamily: 'Helvetica-Bold', color: PALETTE.inkSecondary }}>KNEC Paper / Unit Title</Text>
                  </View>
                  <View style={{ width: '50%', flexDirection: 'row', paddingVertical: 2.5, paddingHorizontal: 7, gap: 5 }}>
                    <Text style={{ width: 14, fontSize: 6.8, fontFamily: 'Helvetica-Bold', color: PALETTE.inkSecondary }}>#</Text>
                    <Text style={{ width: 52, fontSize: 6.8, fontFamily: 'Helvetica-Bold', color: PALETTE.inkSecondary }}>Code</Text>
                    <Text style={{ flex: 1, fontSize: 6.8, fontFamily: 'Helvetica-Bold', color: PALETTE.inkSecondary }}>KNEC Paper / Unit Title</Text>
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
                <View style={styles.tableFooterBar}>
                  <Text style={styles.feeSummaryText}>
                    Format: Paper Code (e.g. 1905/101) followed by Paper Title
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
                  <Text style={[styles.thType, { paddingVertical: cellPy }]}>Sitting</Text>
                </View>
                {vm.allPapers.map((paper, idx) => (
                  <View
                    key={paper.paperCode}
                    style={idx % 2 === 1 ? styles.tableRowAlt : styles.tableRow}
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
                    <Text style={styles.feeSummaryText}>
                      Fee Schedule: {vm.fee.summaryLabel}
                    </Text>
                    <Text style={styles.feeTotalText}>
                      Advised Exam Fee: {formatKes(vm.fee.totalFee)}
                    </Text>
                  </View>
                ) : null}
              </>
            )}
          </View>
        </View>

        {/* SECTION D: 5-STAGE OFFICIAL CLEARANCE & APPROVALS */}
        <View style={styles.approvalsSection}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionHeading}>D. Official Clearance &amp; Approvals</Text>
            <Text style={styles.sectionCaption}>Present Sequentially (Stages 01 to 05)</Text>
          </View>

          {/* 01. HEAD OF DEPARTMENT */}
          <View style={styles.stageCard} wrap={false}>
            <View style={styles.stageHeader}>
              <View style={styles.stageHeaderLeft}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>01</Text>
                </View>
                <Text style={styles.stageTitle}>Head of Department</Text>
              </View>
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
                <Text style={styles.lineFieldLabel}>Comments (Course &amp; Academic Status):</Text>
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
                <Text style={styles.lineFieldLabel}>HOD Sign:</Text>
              </View>
              <View style={[styles.lineField, { flex: 0.7, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Date:</Text>
              </View>
            </View>
          </View>

          {/* 02. ACCOUNTS OFFICE */}
          <View style={styles.stageCard} wrap={false}>
            <View style={styles.stageHeader}>
              <View style={styles.stageHeaderLeft}>
                <View style={styles.stepBadge}>
                  <Text style={styles.stepBadgeText}>02</Text>
                </View>
                <Text style={styles.stageTitle}>Accounts Office (KNEC Exam &amp; Tuition Fees)</Text>
              </View>
              <View style={styles.stageHeaderRight}>
                <PdfCheckbox label="Cleared" />
                <PdfCheckbox label="Not Cleared" />
              </View>
            </View>
            <View style={[styles.stageBodyRow, { paddingTop: rowPaddingY, paddingBottom: rowPaddingY }]}>
              <View style={[styles.lineField, { flex: 1.1, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>KNEC Exam Fee Paid: KES</Text>
              </View>
              <View style={[styles.lineField, { flex: 1, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Fee Balance: KES</Text>
              </View>
              <View style={[styles.lineField, { flex: 1, minHeight: lineHeight }]}>
                <Text style={styles.lineFieldLabel}>Receipt / Ref No.:</Text>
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

          {/* 03. REGISTRAR */}
          <SimpleApprovalStagePdf
            step="03"
            title="Office of the Registrar"
            rowPaddingY={rowPaddingY}
            lineHeight={lineHeight}
          />

          {/* 04. PRINCIPAL */}
          <SimpleApprovalStagePdf
            step="04"
            title="Office of the Principal"
            rowPaddingY={rowPaddingY}
            lineHeight={lineHeight}
          />

          {/* 05. MANAGING DIRECTOR */}
          <SimpleApprovalStagePdf
            step="05"
            title="Office of the Managing Director"
            rowPaddingY={rowPaddingY}
            lineHeight={lineHeight}
          />
        </View>

        {/* FOOTER */}
        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>Ref: {refLabel}</Text>
          <Text style={styles.footerTextItalic}>
            Present sequentially to HOD, Accounts, Registrar, Principal, and Managing Director · File approved copy at Registrar&apos;s Office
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
