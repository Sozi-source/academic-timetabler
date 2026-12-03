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
        className={`inline-flex size-2.5 shrink-0 items-center justify-center rounded-[2px] border-[1.25px] ${
          checked
            ? 'border-black bg-black text-white'
            : 'border-black bg-white text-transparent'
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
      <span className={bold ? 'font-bold text-black' : 'font-medium text-gray-900'}>{label}</span>
    </span>
  );
}

function SimpleApprovalStagePreview({
  step,
  title,
  paddingClass,
  linePbClass,
}: {
  step: number;
  title: string;
  paddingClass: string;
  linePbClass: string;
}) {
  return (
    <div className="overflow-hidden rounded-[3px] border border-black bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black bg-gray-200 px-2.5 py-1">
        <span className="text-[8.5px] font-bold uppercase tracking-wide text-black">
          {step}. {title}
        </span>
        <div className="flex items-center gap-3 text-[8.5px]">
          <PreviewCheckbox label="Approved" />
          <PreviewCheckbox label="Not Approved" />
        </div>
      </div>
      <div
        className={`grid grid-cols-1 sm:grid-cols-[1.9fr_1.05fr_0.65fr] gap-3 ${paddingClass} text-[8.5px] text-gray-900`}
      >
        <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>Comments:</div>
        <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>Signature:</div>
        <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>Date:</div>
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

  return (
    <article className="mx-auto flex min-h-[290mm] w-full max-w-[210mm] flex-col justify-between bg-white p-4 font-sans text-[10px] leading-tight text-black shadow-sm sm:p-[8mm] print:min-h-[282mm] print:w-[210mm] print:max-w-none print:p-[8mm] print:shadow-none [print-color-adjust:exact]">
      <div className="flex flex-1 flex-col">
        {/* CLEAN MASTHEAD */}
        <header className="border-b-2 border-black pb-2 text-center">
          <div className="flex justify-center">
            <Image
              src="/branding/icmhs-logo.png"
              alt="ICMHS Logo"
              width={44}
              height={33}
              className="shrink-0 object-contain"
            />
          </div>
          <h1 className="mt-1 text-[12px] font-extrabold uppercase tracking-wider text-black sm:text-[13px]">
            Imperial College of Medical and Health Sciences
          </h1>
          <h2 className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-black">
            KNEC Examination Registration Form
          </h2>
          <p className="mt-0.5 text-[7.8px] italic text-gray-900">({KNEC_FILING_NOTICE})</p>
        </header>

        {/* STUDENT DETAILS */}
        <section className={sectionGapClass}>
          <div className="overflow-hidden rounded-[3px] border border-black bg-white">
            <div className="border-b border-black bg-gray-200 px-2.5 py-1">
              <h3 className="text-[8.5px] font-bold uppercase tracking-wider text-black">
                Student Details
              </h3>
            </div>
            <div className="px-2.5 py-2">
              <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-[9px] sm:grid-cols-[1.6fr_1fr]">
                <div className="flex items-baseline gap-1.5">
                  <span className="shrink-0 font-semibold text-gray-900">Student Name:</span>
                  <span className="font-bold text-black">{context.student.fullName}</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="shrink-0 font-semibold text-gray-900">Admission No:</span>
                  <span className="font-bold text-black">{context.student.admissionNumber}</span>
                </div>
              </div>
              <div className="mt-1.5 grid grid-cols-1 gap-x-4 gap-y-1.5 text-[9px] sm:grid-cols-[1.6fr_0.65fr_0.8fr]">
                <div className="flex items-baseline gap-1.5">
                  <span className="shrink-0 font-semibold text-gray-900">Course:</span>
                  <span className="font-medium text-gray-900">{context.student.programmeName}</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="shrink-0 font-semibold text-gray-900">Date:</span>
                  {vm.applicationDateLabel ? (
                    <span className="font-medium text-gray-900">{vm.applicationDateLabel}</span>
                  ) : (
                    <span className="flex-1 border-b border-gray-800" />
                  )}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="shrink-0 font-semibold text-gray-900">Sign:</span>
                  <span className="h-3 flex-1 border-b border-gray-800" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* KNEC SERIES & MODULE STRIP */}
        <section
          className={`${sectionGapClass} flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-black bg-gray-100 px-2.5 py-1.5 text-[8.5px]`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-bold uppercase text-black">Series:</span>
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

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold uppercase text-black">Module:</span>
            <PreviewCheckbox
              checked={vm.selectedModules.includes(1)}
              label="I"
              bold={vm.selectedModules.includes(1)}
            />
            <PreviewCheckbox
              checked={vm.selectedModules.includes(2)}
              label="II"
              bold={vm.selectedModules.includes(2)}
            />
            <PreviewCheckbox
              checked={vm.selectedModules.includes(3)}
              label="III"
              bold={vm.selectedModules.includes(3)}
            />
          </div>

          <div className="flex items-center">
            <PreviewCheckbox
              checked={vm.sittingType === 'resit' || vm.sittingType === 'mixed'}
              label="Reassessment"
              bold={vm.sittingType === 'resit' || vm.sittingType === 'mixed'}
            />
          </div>
        </section>

        {/* KNEC EXAMINATION PAPERS TABLE */}
        <section className={sectionGapClass}>
          <div className="overflow-hidden rounded-[3px] border border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black bg-gray-200 px-2.5 py-1">
              <span className="text-[8.5px] font-bold uppercase tracking-wider text-black">
                KNEC Examination Papers Registering
              </span>
              <span className="text-[8px] font-bold text-black">
                {vm.allPapers.length} Paper{vm.allPapers.length === 1 ? '' : 's'} ·{' '}
                {vm.moduleCodesLabel}
              </span>
            </div>
            <table className="w-full border-collapse text-[8.5px]">
              <caption className="sr-only">KNEC Examination Papers Registering</caption>
              <thead>
                <tr className="border-b border-black bg-gray-100 font-bold text-black">
                  <th className="w-8 border-r border-gray-800 p-1 text-center">S/N</th>
                  <th className="w-20 border-r border-gray-800 p-1 text-left">Module</th>
                  <th className="w-24 border-r border-gray-800 p-1 text-left">Paper Code</th>
                  <th className="border-r border-gray-800 p-1 text-left">Paper Title</th>
                  <th className="w-20 p-1 text-center">Type</th>
                </tr>
              </thead>
              <tbody>
                {vm.allPapers.map((paper, idx) => (
                  <tr
                    key={paper.paperCode}
                    className="border-b border-gray-700 last:border-b-0 odd:bg-white even:bg-gray-50"
                  >
                    <td className="border-r border-gray-700 p-1 text-center font-semibold text-gray-900">
                      {idx + 1}
                    </td>
                    <td className="border-r border-gray-700 p-1 font-semibold text-gray-900">
                      {paper.moduleCode}
                    </td>
                    <td className="border-r border-gray-700 p-1 font-bold text-black">
                      {paper.paperCode}
                    </td>
                    <td className="border-r border-gray-700 p-1 text-gray-900">
                      {paper.paperName}
                    </td>
                    <td className="p-1 text-center text-[8px] font-bold uppercase text-black">
                      {paper.isResit ? 'Resit' : 'Normal'}
                    </td>
                  </tr>
                ))}
              </tbody>
              {vm.fee ? (
                <tfoot>
                  <tr className="border-t border-black bg-gray-200 text-[8.5px] text-black">
                    <td colSpan={5} className="px-2 py-1 text-right font-extrabold text-black">
                      Advised Exam Fee: {formatKes(vm.fee.totalFee)}
                    </td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        </section>

        {/* OFFICIAL CLEARANCE & APPROVALS */}
        <section className={`flex flex-1 flex-col justify-between gap-1.5 ${sectionGapClass}`}>
          {/* 1. HOD */}
          <div className="overflow-hidden rounded-[3px] border border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black bg-gray-200 px-2.5 py-1">
              <span className="text-[8.5px] font-bold uppercase tracking-wide text-black">
                1. Head of Department
              </span>
              <div className="flex flex-wrap items-center gap-3 text-[8.5px]">
                <span className="font-bold text-black">POE Complete:</span>
                <PreviewCheckbox label="YES" />
                <PreviewCheckbox label="NO" />
                <span className="font-bold text-black">
                  {vm.fee ? `Advised: ${formatKes(vm.fee.totalFee)}` : 'Advised: KES ________'}
                </span>
              </div>
            </div>
            <div className={`${cardPaddingClass} text-[8.5px] text-gray-900`}>
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>
                Comments (Course Status):
              </div>
            </div>
            <div
              className={`grid grid-cols-1 sm:grid-cols-[auto_1.05fr_1fr_0.7fr] gap-3 ${cardPaddingClass} pt-0 text-[8.5px] text-gray-900 items-end`}
            >
              <div className="flex items-center gap-2.5 pb-1">
                <PreviewCheckbox label="Approved" />
                <PreviewCheckbox label="Not Approved" />
              </div>
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>
                Confirmed Fee: KES
              </div>
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>Sign:</div>
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>Date:</div>
            </div>
          </div>

          {/* 2. ACCOUNTS */}
          <div className="overflow-hidden rounded-[3px] border border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black bg-gray-200 px-2.5 py-1">
              <span className="text-[8.5px] font-bold uppercase tracking-wide text-black">
                2. Accounts Office
              </span>
              <div className="flex items-center gap-3 text-[8.5px]">
                <PreviewCheckbox label="Cleared" />
                <PreviewCheckbox label="Not Cleared" />
              </div>
            </div>
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${cardPaddingClass} text-[8.5px] text-gray-900`}
            >
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>
                KNEC Exam Fee Paid: KES
              </div>
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>
                Fee Balance: KES
              </div>
            </div>
            <div
              className={`grid grid-cols-1 sm:grid-cols-[1.35fr_1fr_0.7fr] gap-3 ${cardPaddingClass} pt-0 text-[8.5px] text-gray-900`}
            >
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>
                Accounts Officer:
              </div>
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>
                Signature:
              </div>
              <div className={`border-b border-gray-800 ${linePbClass} font-semibold`}>Date:</div>
            </div>
          </div>

          {/* 3. REGISTRAR */}
          <SimpleApprovalStagePreview
            step={3}
            title="Registrar"
            paddingClass={cardPaddingClass}
            linePbClass={linePbClass}
          />

          {/* 4. PRINCIPAL */}
          <SimpleApprovalStagePreview
            step={4}
            title="Principal"
            paddingClass={cardPaddingClass}
            linePbClass={linePbClass}
          />

          {/* 5. MANAGING DIRECTOR */}
          <SimpleApprovalStagePreview
            step={5}
            title="Managing Director"
            paddingClass={cardPaddingClass}
            linePbClass={linePbClass}
          />
        </section>
      </div>

      {/* FOOTER */}
      <footer className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-black pt-1.5 text-[7.5px] font-medium text-gray-900">
        <span>Ref: {refLabel}</span>
        <span className="italic">Approved copy must be filed at the Registrar&apos;s Office.</span>
      </footer>
    </article>
  );
}
