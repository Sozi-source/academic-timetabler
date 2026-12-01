import Image from 'next/image';

import { formatKes } from './fee-calculator';
import { KNEC_FILING_NOTICE, deriveKnecFormViewModel } from './form-helpers';
import type { KnecBookingFormContext } from './types';

function PreviewCheckbox({
  checked = false,
  label,
  bold = false,
}: {
  checked?: boolean;
  label: string;
  bold?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className={`inline-flex size-2.5 shrink-0 items-center justify-center rounded-[2px] border ${
          checked
            ? 'border-gray-900 bg-gray-900 text-white'
            : 'border-gray-500 bg-white text-transparent'
        }`}
      >
        {checked ? (
          <svg viewBox="0 0 10 10" className="size-2">
            <path
              d="M1.8 5.2 L4.1 7.6 L8.4 2.5"
              stroke="currentColor"
              strokeWidth="1.8"
              fill="none"
            />
          </svg>
        ) : null}
      </span>
      <span className={bold ? 'font-bold text-gray-900' : 'text-gray-700'}>{label}</span>
    </span>
  );
}

function SimpleApprovalStagePreview({
  step,
  title,
  paddingClass,
  linePbClass,
}: {
  step: string;
  title: string;
  paddingClass: string;
  linePbClass: string;
}) {
  return (
    <div className="overflow-hidden rounded-[3px] border border-gray-300 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-2.5 py-1">
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center justify-center rounded-[2px] bg-gray-800 px-1.5 py-0.5 text-[7.5px] font-bold tracking-wider text-white">
            {step}
          </span>
          <span className="text-[8.5px] font-bold uppercase tracking-wide text-gray-900">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[8.5px]">
          <PreviewCheckbox label="Approved" />
          <PreviewCheckbox label="Not Approved" />
        </div>
      </div>
      <div
        className={`grid grid-cols-1 sm:grid-cols-[1.9fr_1.05fr_0.65fr] gap-3 ${paddingClass} text-[8.5px] text-gray-700`}
      >
        <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>Comments:</div>
        <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>Signature:</div>
        <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>Date:</div>
      </div>
    </div>
  );
}

export function KnecBookingFormPreview({ context }: { context: KnecBookingFormContext }) {
  const vm = deriveKnecFormViewModel(context);
  const compact = vm.allPapers.length > 7;
  const cardPaddingClass = compact ? 'px-2.5 py-1.5' : 'px-2.5 py-2';
  const linePbClass = compact ? 'pb-1.5' : 'pb-2';
  const sectionGapClass = compact ? 'mt-2' : 'mt-2.5';

  const refLabel = vm.clearanceRef ?? 'ICMHS / KNEC / ________';
  const seriesLabel = vm.seriesName ?? 'Mar/Apr · Jul/Aug · Nov/Dec';

  return (
    <article className="mx-auto flex min-h-[290mm] w-full max-w-[210mm] flex-col justify-between bg-white p-4 font-sans text-[10px] leading-tight text-gray-800 shadow-sm sm:p-[7mm] print:min-h-[282mm] print:w-[210mm] print:max-w-none print:p-[7mm] print:shadow-none">
      <div className="flex flex-1 flex-col">
        {/* MASTHEAD */}
        <header>
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
            <div className="hidden sm:block text-left">
              <p className="text-[7.5px] font-bold uppercase tracking-wider text-gray-500">
                Office of the Registrar
              </p>
              <p className="text-[7.5px] text-gray-500">KNEC Examination Desk</p>
            </div>
            <div className="flex justify-center">
              <Image
                src="/branding/icmhs-logo.png"
                alt="ICMHS Logo"
                width={44}
                height={33}
                className="shrink-0 object-contain"
              />
            </div>
            <div className="flex justify-center sm:justify-end">
              <div className="rounded-[3px] border border-gray-300 bg-gray-50 px-2.5 py-1 text-center sm:text-right">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  KNEC Exam Series
                </span>
                <span className="block text-[9px] font-bold text-gray-900">{seriesLabel}</span>
                <span className="block font-mono text-[7.5px] text-gray-600">Ref: {refLabel}</span>
              </div>
            </div>
          </div>

          <div className="mt-1 border-b-[1.5px] border-gray-900 pb-1.5 text-center">
            <h1 className="text-[11.5px] font-extrabold uppercase tracking-wider text-gray-900 sm:text-[12.5px]">
              Imperial College of Medical and Health Sciences
            </h1>
            <p className="mt-0.5 text-[7.5px] italic text-gray-500">
              Committed to Professional Excellence
            </p>
          </div>

          <div className="mt-1.5 rounded-[3px] border border-gray-300 bg-gray-100 px-3 py-1 text-center">
            <h2 className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-gray-900">
              KNEC Examination Registration &amp; Clearance Form
            </h2>
          </div>

          <p className="mt-1 px-2 text-center text-[7.8px] italic text-gray-600">
            ({KNEC_FILING_NOTICE})
          </p>
        </header>

        {/* SECTION A: STUDENT DETAILS */}
        <section className={sectionGapClass}>
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-[8px] font-bold uppercase tracking-wider text-gray-900">
              A. Student Details
            </h3>
            <span className="text-[7.5px] italic text-gray-500">
              Surname, First Name, Other Names
            </span>
          </div>
          <div className="overflow-hidden rounded-[3px] border border-gray-300 bg-white">
            <div className="grid grid-cols-1 divide-y divide-gray-200 border-b border-gray-200 sm:grid-cols-[1.8fr_1fr] sm:divide-x sm:divide-y-0">
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  Candidate Name
                </span>
                <span className="mt-0.5 block text-[9px] font-bold text-gray-900">
                  {context.student.fullName}
                </span>
              </div>
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  Department / Intake
                </span>
                <span className="mt-0.5 block text-[9px] text-gray-800">
                  {context.student.departmentName}
                  {context.student.cohortName ? ` · ${context.student.cohortName}` : ''}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 divide-y divide-gray-200 border-b border-gray-200 sm:grid-cols-[1.2fr_1.1fr_1fr] sm:divide-x sm:divide-y-0">
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  Admission Number
                </span>
                <span className="mt-0.5 block text-[9px] font-bold text-gray-900">
                  {context.student.admissionNumber}
                </span>
              </div>
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  KNEC Index Number
                </span>
                <span className="mt-0.5 block text-[9px] text-gray-800">
                  {context.student.knecIndexNumber ?? 'To be assigned'}
                </span>
              </div>
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  Date of Application
                </span>
                {vm.applicationDateLabel ? (
                  <span className="mt-0.5 block text-[9px] text-gray-800">
                    {vm.applicationDateLabel}
                  </span>
                ) : (
                  <div className="mt-2 h-2.5 border-b border-gray-400" />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 divide-y divide-gray-200 sm:grid-cols-[1.8fr_1fr] sm:divide-x sm:divide-y-0">
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  Course / Programme Track
                </span>
                <span className="mt-0.5 block text-[9px] text-gray-800">
                  {context.student.programmeName}
                </span>
              </div>
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  Candidate Signature
                </span>
                <div className="mt-2 h-2.5 border-b border-gray-400" />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION B: EXAMINATION SERIES & KNEC MODULE */}
        <section className={sectionGapClass}>
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-[8px] font-bold uppercase tracking-wider text-gray-900">
              B. Examination Series &amp; KNEC Module
            </h3>
            <span className="text-[7.5px] italic text-gray-500">Modular Registration Only</span>
          </div>
          <div className="overflow-hidden rounded-[3px] border border-gray-300 bg-white">
            <div className="border-b border-gray-200 px-2 py-1.5">
              <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                Examination Series
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-4 text-[8.5px]">
                <PreviewCheckbox
                  checked={vm.seriesWindow === 'mar_apr'}
                  label={`Mar/Apr ${vm.seriesWindow === 'mar_apr' && vm.seriesYear ? vm.seriesYear : '202__'}`}
                  bold={vm.seriesWindow === 'mar_apr'}
                />
                <PreviewCheckbox
                  checked={vm.seriesWindow === 'jul_aug'}
                  label={`Jul/Aug ${vm.seriesWindow === 'jul_aug' && vm.seriesYear ? vm.seriesYear : '202__'}`}
                  bold={vm.seriesWindow === 'jul_aug'}
                />
                <PreviewCheckbox
                  checked={vm.seriesWindow === 'nov_dec'}
                  label={`Nov/Dec ${vm.seriesWindow === 'nov_dec' && vm.seriesYear ? vm.seriesYear : '202__'}`}
                  bold={vm.seriesWindow === 'nov_dec'}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 divide-y divide-gray-200 sm:grid-cols-[1.15fr_1fr] sm:divide-x sm:divide-y-0">
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  KNEC Module {vm.moduleCodesLabel ? `(${vm.moduleCodesLabel})` : ''}
                </span>
                <div className="mt-1 flex flex-wrap items-center gap-3.5 text-[8.5px]">
                  <PreviewCheckbox
                    checked={vm.selectedModules.includes(1)}
                    label="Module I"
                    bold={vm.selectedModules.includes(1)}
                  />
                  <PreviewCheckbox
                    checked={vm.selectedModules.includes(2)}
                    label="Module II"
                    bold={vm.selectedModules.includes(2)}
                  />
                  <PreviewCheckbox
                    checked={vm.selectedModules.includes(3)}
                    label="Module III"
                    bold={vm.selectedModules.includes(3)}
                  />
                </div>
              </div>
              <div className="px-2 py-1.5">
                <span className="block text-[7px] font-bold uppercase tracking-wider text-gray-500">
                  Sitting Category
                </span>
                <div className="mt-1 flex flex-wrap items-center gap-3.5 text-[8.5px]">
                  <PreviewCheckbox
                    checked={vm.sittingType === 'normal' || vm.sittingType === 'mixed'}
                    label="Normal Sitting"
                    bold={vm.sittingType === 'normal'}
                  />
                  <PreviewCheckbox
                    checked={vm.sittingType === 'resit' || vm.sittingType === 'mixed'}
                    label="Reassessment (Resit)"
                    bold={vm.sittingType === 'resit' || vm.sittingType === 'mixed'}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION C: REGISTERED KNEC PAPERS TABLE */}
        <section className={sectionGapClass}>
          <div className="overflow-hidden rounded-[3px] border border-gray-300 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-300 bg-gray-100 px-2.5 py-1">
              <span className="text-[8.5px] font-bold uppercase tracking-wider text-gray-900">
                C. KNEC Examination Papers Registering
              </span>
              <span className="text-[8px] font-semibold text-gray-700">
                {vm.allPapers.length} Paper{vm.allPapers.length === 1 ? '' : 's'} ·{' '}
                {vm.moduleCodesLabel}
              </span>
            </div>
            <table className="w-full border-collapse text-[8.5px]">
              <thead>
                <tr className="border-b border-gray-300 bg-gray-50 font-bold text-gray-700">
                  <th className="w-8 border-r border-gray-200 p-1 text-center">S/N</th>
                  <th className="w-20 border-r border-gray-200 p-1 text-left">Module</th>
                  <th className="w-24 border-r border-gray-200 p-1 text-left">Paper Code</th>
                  <th className="border-r border-gray-200 p-1 text-left">Paper Title</th>
                  <th className="w-20 p-1 text-center">Sitting</th>
                </tr>
              </thead>
              <tbody>
                {vm.allPapers.map((paper, idx) => (
                  <tr
                    key={paper.paperCode}
                    className="border-b border-gray-200 odd:bg-white even:bg-gray-50/60"
                  >
                    <td className="border-r border-gray-200 p-1 text-center font-medium text-gray-500">
                      {idx + 1}
                    </td>
                    <td className="border-r border-gray-200 p-1 font-semibold text-gray-800">
                      {paper.moduleCode}
                    </td>
                    <td className="border-r border-gray-200 p-1 font-bold text-gray-900">
                      {paper.paperCode}
                    </td>
                    <td className="border-r border-gray-200 p-1 text-gray-800">
                      {paper.paperName}
                    </td>
                    <td className="p-1 text-center text-[8px] font-bold uppercase text-gray-700">
                      {paper.isResit ? 'Resit' : 'Normal'}
                    </td>
                  </tr>
                ))}
              </tbody>
              {vm.fee ? (
                <tfoot>
                  <tr className="border-t border-gray-300 bg-gray-100 text-[8.5px] text-gray-900">
                    <td colSpan={3} className="px-2 py-1 text-gray-700">
                      Fee Schedule: {vm.fee.summaryLabel}
                    </td>
                    <td colSpan={2} className="px-2 py-1 text-right font-extrabold text-gray-900">
                      Advised Exam Fee: {formatKes(vm.fee.totalFee)}
                    </td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        </section>

        {/* SECTION D: 5-STAGE OFFICIAL CLEARANCE & APPROVALS */}
        <section className={`flex flex-1 flex-col justify-between gap-1.5 ${sectionGapClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-[8px] font-bold uppercase tracking-wider text-gray-900">
              D. Official Clearance &amp; Approvals
            </h3>
            <span className="text-[7.5px] italic text-gray-500">
              Present Sequentially (Stages 01 to 05)
            </span>
          </div>

          {/* 01. HOD */}
          <div className="overflow-hidden rounded-[3px] border border-gray-300 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-2.5 py-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center justify-center rounded-[2px] bg-gray-800 px-1.5 py-0.5 text-[7.5px] font-bold tracking-wider text-white">
                  01
                </span>
                <span className="text-[8.5px] font-bold uppercase tracking-wide text-gray-900">
                  Head of Department
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[8.5px]">
                <span className="font-bold text-gray-900">POE Complete:</span>
                <PreviewCheckbox label="YES" />
                <PreviewCheckbox label="NO" />
                <span className="font-bold text-gray-900">
                  {vm.fee ? `Advised: ${formatKes(vm.fee.totalFee)}` : 'Advised: KES ________'}
                </span>
              </div>
            </div>
            <div className={`${cardPaddingClass} text-[8.5px] text-gray-700`}>
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>
                Comments (Course &amp; Academic Status):
              </div>
            </div>
            <div
              className={`grid grid-cols-1 sm:grid-cols-[auto_1.05fr_1fr_0.7fr] gap-3 ${cardPaddingClass} pt-0 text-[8.5px] text-gray-700 items-end`}
            >
              <div className="flex items-center gap-2.5 pb-1">
                <PreviewCheckbox label="Approved" />
                <PreviewCheckbox label="Not Approved" />
              </div>
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>
                Confirmed Fee: KES
              </div>
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>
                HOD Sign:
              </div>
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>Date:</div>
            </div>
          </div>

          {/* 02. ACCOUNTS */}
          <div className="overflow-hidden rounded-[3px] border border-gray-300 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-2.5 py-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center justify-center rounded-[2px] bg-gray-800 px-1.5 py-0.5 text-[7.5px] font-bold tracking-wider text-white">
                  02
                </span>
                <span className="text-[8.5px] font-bold uppercase tracking-wide text-gray-900">
                  Accounts Office (KNEC Exam &amp; Tuition Fees)
                </span>
              </div>
              <div className="flex items-center gap-3 text-[8.5px]">
                <PreviewCheckbox label="Cleared" />
                <PreviewCheckbox label="Not Cleared" />
              </div>
            </div>
            <div
              className={`grid grid-cols-1 sm:grid-cols-[1.1fr_1fr_1fr] gap-3 ${cardPaddingClass} text-[8.5px] text-gray-700`}
            >
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>
                KNEC Exam Fee Paid: KES
              </div>
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>
                Fee Balance: KES
              </div>
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>
                Receipt / Ref No.:
              </div>
            </div>
            <div
              className={`grid grid-cols-1 sm:grid-cols-[1.35fr_1fr_0.7fr] gap-3 ${cardPaddingClass} pt-0 text-[8.5px] text-gray-700`}
            >
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>
                Accounts Officer:
              </div>
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>
                Signature:
              </div>
              <div className={`border-b border-gray-400 ${linePbClass} font-semibold`}>Date:</div>
            </div>
          </div>

          {/* 03. REGISTRAR */}
          <SimpleApprovalStagePreview
            step="03"
            title="Office of the Registrar"
            paddingClass={cardPaddingClass}
            linePbClass={linePbClass}
          />

          {/* 04. PRINCIPAL */}
          <SimpleApprovalStagePreview
            step="04"
            title="Office of the Principal"
            paddingClass={cardPaddingClass}
            linePbClass={linePbClass}
          />

          {/* 05. MANAGING DIRECTOR */}
          <SimpleApprovalStagePreview
            step="05"
            title="Office of the Managing Director"
            paddingClass={cardPaddingClass}
            linePbClass={linePbClass}
          />
        </section>
      </div>

      {/* FOOTER */}
      <footer className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-300 pt-1.5 text-[7.5px] text-gray-500">
        <span>Ref: {refLabel}</span>
        <span className="italic">
          Present sequentially to HOD, Accounts, Registrar, Principal, and Managing Director · File
          approved copy at Registrar&apos;s Office
        </span>
      </footer>
    </article>
  );
}
