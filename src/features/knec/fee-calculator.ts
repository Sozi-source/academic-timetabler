export interface KnecFeePaperInput {
  moduleCode?: string | null;
  paperCode: string;
  paperName?: string | null;
  paperType?: string | null;
  isResit?: boolean;
}

export interface KnecFeeBreakdown {
  level: 'certificate' | 'diploma';
  mode: 'normal' | 'referral' | 'mixed' | 'empty';
  paperCount: number;
  normalPaperCount: number;
  referralPaperCount: number;
  basicFee: number;
  paperFeeRate: number;
  papersSubtotal: number;
  referralFeeRate: number;
  referralSubtotal: number;
  practicalFee: number;
  projectFee: number;
  institutionalAdminFee: number;
  totalFee: number;
  knecRemittanceFee: number;
  summaryLabel: string;
}

const CERTIFICATE_BASIC_FEE = 1200;
const CERTIFICATE_PAPER_FEE = 1000;
const CERTIFICATE_REFERRAL_FEE = 2650;

const DIPLOMA_BASIC_FEE = 1500;
const DIPLOMA_PAPER_FEE = 1350;
const DIPLOMA_REFERRAL_FEE = 3300;

const INSTITUTIONAL_ADMIN_FEE = 2000;
const PROJECT_SURCHARGE = 450;
const MAX_REFERRAL_RATE_PAPERS = 3;

export function formatKes(amount: number): string {
  return `KES ${amount.toLocaleString('en-KE')}`;
}

function inferPaperLevel(
  paper: KnecFeePaperInput,
  fallbackLevel: 'certificate' | 'diploma',
): 'certificate' | 'diploma' {
  const code = `${paper.paperCode ?? ''} ${paper.moduleCode ?? ''}`.trim();
  if (/^29\d{2}/.test(code) || /\b29\d{2}\//.test(code)) return 'diploma';
  if (/^19\d{2}/.test(code) || /\b19\d{2}\//.test(code)) return 'certificate';
  return fallbackLevel;
}

function inferProgrammeFallbackLevel(programmeCode?: string | null): 'certificate' | 'diploma' {
  const normalized = (programmeCode ?? '').trim().toUpperCase();
  if (normalized.startsWith('D') && !normalized.startsWith('DOC')) {
    return 'diploma';
  }
  return 'certificate';
}

function isProjectPaper(paper: KnecFeePaperInput): boolean {
  if (paper.paperType === 'trade_project') return true;
  if (/project/i.test(paper.paperName ?? '')) return true;
  return /\/(207|307)$/i.test((paper.paperCode ?? '').trim());
}

/**
 * Computes ICMHS KNEC examination fees for Nutrition & Dietetics matching KNEC_Fees_Calculator_ICMHS.xlsx:
 * - Certificate (1905): Basic KES 1,200, Paper KES 1,000, Referral KES 2,650/paper (<=3)
 * - Diploma (2916): Basic KES 1,500, Paper KES 1,350, Referral KES 3,300/paper (<=3)
 * - Institutional/Admin Charges: KES 2,000 uniform per candidate sitting
 * - Trade Project Fee: KES 450 when applicable
 */
export function calculateKnecBookingFee(input: {
  programmeCode?: string | null;
  papers: KnecFeePaperInput[];
}): KnecFeeBreakdown {
  const fallbackLevel = inferProgrammeFallbackLevel(input.programmeCode);
  const papers = input.papers;

  if (papers.length === 0) {
    return {
      level: fallbackLevel,
      mode: 'empty',
      paperCount: 0,
      normalPaperCount: 0,
      referralPaperCount: 0,
      basicFee: 0,
      paperFeeRate: fallbackLevel === 'diploma' ? DIPLOMA_PAPER_FEE : CERTIFICATE_PAPER_FEE,
      papersSubtotal: 0,
      referralFeeRate: fallbackLevel === 'diploma' ? DIPLOMA_REFERRAL_FEE : CERTIFICATE_REFERRAL_FEE,
      referralSubtotal: 0,
      practicalFee: 0,
      projectFee: 0,
      institutionalAdminFee: 0,
      totalFee: 0,
      knecRemittanceFee: 0,
      summaryLabel: 'No papers selected',
    };
  }

  const levels = papers.map((p) => inferPaperLevel(p, fallbackLevel));
  const primaryLevel: 'certificate' | 'diploma' = levels.includes('diploma')
    ? 'diploma'
    : 'certificate';

  const referralPapers = papers.filter((p) => Boolean(p.isResit));
  const normalPapers = papers.filter((p) => !p.isResit);

  if (normalPapers.length === 0 && referralPapers.length <= MAX_REFERRAL_RATE_PAPERS) {
    const referralSubtotal = referralPapers.reduce((sum, paper) => {
      const lvl = inferPaperLevel(paper, fallbackLevel);
      return sum + (lvl === 'diploma' ? DIPLOMA_REFERRAL_FEE : CERTIFICATE_REFERRAL_FEE);
    }, 0);
    const rateDisplay =
      primaryLevel === 'diploma' ? DIPLOMA_REFERRAL_FEE : CERTIFICATE_REFERRAL_FEE;

    return {
      level: primaryLevel,
      mode: 'referral',
      paperCount: papers.length,
      normalPaperCount: 0,
      referralPaperCount: referralPapers.length,
      basicFee: 0,
      paperFeeRate: 0,
      papersSubtotal: 0,
      referralFeeRate: rateDisplay,
      referralSubtotal,
      practicalFee: 0,
      projectFee: 0,
      institutionalAdminFee: 0,
      totalFee: referralSubtotal,
      knecRemittanceFee: referralSubtotal,
      summaryLabel: `Referral ${referralPapers.length} x ${rateDisplay.toLocaleString('en-KE')}`,
    };
  }

  const basicFee =
    primaryLevel === 'diploma' ? DIPLOMA_BASIC_FEE : CERTIFICATE_BASIC_FEE;
  const paperFeeRate =
    primaryLevel === 'diploma' ? DIPLOMA_PAPER_FEE : CERTIFICATE_PAPER_FEE;
  const papersSubtotal = papers.reduce((sum, paper) => {
    const lvl = inferPaperLevel(paper, fallbackLevel);
    return sum + (lvl === 'diploma' ? DIPLOMA_PAPER_FEE : CERTIFICATE_PAPER_FEE);
  }, 0);

  const practicalFee = 0;
  const projectFee = papers.some(isProjectPaper) ? PROJECT_SURCHARGE : 0;
  const institutionalAdminFee = INSTITUTIONAL_ADMIN_FEE;

  const totalFee =
    basicFee + papersSubtotal + practicalFee + projectFee + institutionalAdminFee;
  const knecRemittanceFee = totalFee - institutionalAdminFee;

  const parts: string[] = [
    `Basic ${basicFee.toLocaleString('en-KE')}`,
    `${papers.length} Paper${papers.length === 1 ? '' : 's'} ${papersSubtotal.toLocaleString('en-KE')}`,
  ];
  if (projectFee > 0) parts.push(`Project ${projectFee}`);
  parts.push(`Admin ${institutionalAdminFee.toLocaleString('en-KE')}`);

  return {
    level: primaryLevel,
    mode: referralPapers.length > 0 && normalPapers.length > 0 ? 'mixed' : 'normal',
    paperCount: papers.length,
    normalPaperCount: normalPapers.length,
    referralPaperCount: referralPapers.length,
    basicFee,
    paperFeeRate,
    papersSubtotal,
    referralFeeRate: primaryLevel === 'diploma' ? DIPLOMA_REFERRAL_FEE : CERTIFICATE_REFERRAL_FEE,
    referralSubtotal: 0,
    practicalFee,
    projectFee,
    institutionalAdminFee,
    totalFee,
    knecRemittanceFee,
    summaryLabel: parts.join(' + '),
  };
}
