import { compareKnecSeriesDesc } from './submissions';
import type { StoredModuleStatusInput } from './domain';
import type {
  KnecBookingRecord,
  KnecModuleCompletionSource,
  KnecModuleStatus,
} from './types';

export const CERT_KNEC_PROGRAMME_CODES = new Set(['CHN', 'CND']);
export const TRANSITION_KNEC_PROGRAMME_CODES = new Set(['DHNT', 'DNDT']);
export const SHARED_TRANSITION_MODULE_CODES = new Set(['1905/1', '1905/2']);

export function isCertKnecProgramme(code: string | null | undefined): boolean {
  return CERT_KNEC_PROGRAMME_CODES.has((code ?? '').trim().toUpperCase());
}

export function isTransitionKnecProgramme(code: string | null | undefined): boolean {
  return TRANSITION_KNEC_PROGRAMME_CODES.has((code ?? '').trim().toUpperCase());
}

export function isSharedTransitionModuleCode(moduleCode: string | null | undefined): boolean {
  return SHARED_TRANSITION_MODULE_CODES.has((moduleCode ?? '').trim());
}

export interface TransitionMatchStudentInput {
  id: string;
  admissionNumber: string;
  fullName: string;
  programmeCode: string;
  lifecycleStatus: string;
  previousStudentId?: string | null;
  kcseIndexNumber?: string | null;
  nationalIdNumber?: string | null;
  knecIndexNumber?: string | null;
  phoneNumber?: string | null;
  birthCertificateEntryNumber?: string | null;
}

export interface TransitionLinkInfo {
  peerId: string;
  certStudentId: string;
  transStudentId: string;
  relationship: 'previous_cert' | 'transition_diploma';
  matchReason: string;
}

export interface UnifiedTransitionGroupResult {
  peerByStudentId: Map<string, TransitionLinkInfo>;
  pairs: Array<{
    certStudentId: string;
    transStudentId: string;
    matchReason: string;
  }>;
}

function normalizeIdToken(value: string | null | undefined): string {
  const cleaned = (value ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (cleaned.length < 5 || /^0+$/.test(cleaned)) return '';
  return cleaned;
}

export function normalizeTransitionNameTokens(name: string | null | undefined): string[] {
  return (name ?? '')
    .toUpperCase()
    .replace(/'/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function uniqueTokens(tokens: string[]): string[] {
  return Array.from(new Set(tokens));
}

function countSharedDistinctTokens(a: string[], b: string[], minLen = 1): number {
  const setB = new Set(b.filter((t) => t.length >= minLen));
  return uniqueTokens(a).filter((t) => t.length >= minLen && setB.has(t)).length;
}

function isSubsetNameMatch(tokensA: string[], tokensB: string[]): boolean {
  const uniqA = uniqueTokens(tokensA);
  const uniqB = uniqueTokens(tokensB);
  const smaller = uniqA.length <= uniqB.length ? uniqA : uniqB;
  const larger = new Set(uniqA.length <= uniqB.length ? uniqB : uniqA);
  if (smaller.length < 2) return false;
  return smaller.every((tok) => larger.has(tok));
}

function isExactTokenSetMatch(tokensA: string[], tokensB: string[]): boolean {
  const uniqA = uniqueTokens(tokensA);
  const uniqB = uniqueTokens(tokensB);
  if (uniqA.length < 2 || uniqA.length !== uniqB.length) return false;
  const keyA = [...uniqA].sort().join(' ');
  const keyB = [...uniqB].sort().join(' ');
  return keyA === keyB;
}

/**
 * Matches CHN/CND certificate student records with their corresponding DHNT/DNDT
 * transition student records in the same department.
 * Explicit `previousStudentId` links take precedence; unlinked pairs are matched
 * using KCSE index, KNEC index, National ID + name overlap, exact normalized name,
 * or unambiguous subset-token name match (e.g. missing middle name).
 */
export function buildUnifiedTransitionGroups(
  students: TransitionMatchStudentInput[],
): UnifiedTransitionGroupResult {
  const peerByStudentId = new Map<string, TransitionLinkInfo>();
  const pairs: Array<{
    certStudentId: string;
    transStudentId: string;
    matchReason: string;
  }> = [];

  const certStudents = students.filter((s) => isCertKnecProgramme(s.programmeCode));
  const transStudents = students.filter((s) => isTransitionKnecProgramme(s.programmeCode));
  if (certStudents.length === 0 || transStudents.length === 0) {
    return { peerByStudentId, pairs };
  }

  const certById = new Map(certStudents.map((s) => [s.id, s]));
  const usedCertIds = new Set<string>();
  const usedTransIds = new Set<string>();

  const linkPair = (certId: string, transId: string, matchReason: string) => {
    if (usedCertIds.has(certId) || usedTransIds.has(transId)) return;
    usedCertIds.add(certId);
    usedTransIds.add(transId);
    pairs.push({ certStudentId: certId, transStudentId: transId, matchReason });
    peerByStudentId.set(transId, {
      peerId: certId,
      certStudentId: certId,
      transStudentId: transId,
      relationship: 'previous_cert',
      matchReason,
    });
    peerByStudentId.set(certId, {
      peerId: transId,
      certStudentId: certId,
      transStudentId: transId,
      relationship: 'transition_diploma',
      matchReason,
    });
  };

  // Pass 0: Explicit database link via previous_student_id (prefer active transition rows first)
  const sortedTransForExplicit = [...transStudents].sort((a, b) => {
    const aActive = a.lifecycleStatus === 'active' ? 1 : 0;
    const bActive = b.lifecycleStatus === 'active' ? 1 : 0;
    return bActive - aActive;
  });

  for (const trans of sortedTransForExplicit) {
    if (!trans.previousStudentId) continue;
    const cert = certById.get(trans.previousStudentId);
    if (!cert) continue;
    linkPair(cert.id, trans.id, 'explicit_link');
  }

  // Pass 1: Intelligent identity matching for unlinked transition students
  for (const trans of sortedTransForExplicit) {
    if (usedTransIds.has(trans.id)) continue;

    const tTokens = normalizeTransitionNameTokens(trans.fullName);
    const tKcse = normalizeIdToken(trans.kcseIndexNumber);
    const tNat = normalizeIdToken(trans.nationalIdNumber);
    const tKnec = normalizeIdToken(trans.knecIndexNumber);

    const scoredCandidates: Array<{ certId: string; score: number; reason: string }> = [];

    for (const cert of certStudents) {
      if (usedCertIds.has(cert.id)) continue;

      const cTokens = normalizeTransitionNameTokens(cert.fullName);
      const cKcse = normalizeIdToken(cert.kcseIndexNumber);
      const cNat = normalizeIdToken(cert.nationalIdNumber);
      const cKnec = normalizeIdToken(cert.knecIndexNumber);

      const hasKcseMatch = Boolean(tKcse && cKcse && tKcse === cKcse);
      const hasKcseConflict = Boolean(tKcse && cKcse && tKcse !== cKcse);
      const hasKnecMatch = Boolean(tKnec && cKnec && tKnec === cKnec);
      const hasNatMatch = Boolean(tNat && cNat && tNat === cNat);
      const sharedNonTrivialTokens = countSharedDistinctTokens(tTokens, cTokens, 3);
      const exactName = isExactTokenSetMatch(tTokens, cTokens);
      const subsetName = !exactName && isSubsetNameMatch(tTokens, cTokens);

      let score = 0;
      const reasons: string[] = [];

      if (hasKcseMatch) {
        score += 100;
        reasons.push('kcse_index');
      }
      if (hasKnecMatch && sharedNonTrivialTokens >= 1) {
        score += 90;
        reasons.push('knec_index');
      }
      if (hasNatMatch && sharedNonTrivialTokens >= 1) {
        score += 80;
        reasons.push('national_id');
      }
      if (exactName && !hasKcseConflict) {
        score += 70;
        reasons.push('exact_name');
      } else if (subsetName && !hasKcseConflict) {
        score += 50;
        reasons.push('subset_name');
      }

      // Require at least 1 shared name token even on KCSE match if both names are non-empty,
      // guarding against clerical KCSE typos shared between unrelated people.
      if (score > 0 && tTokens.length > 0 && cTokens.length > 0 && sharedNonTrivialTokens === 0) {
        continue;
      }

      if (score >= 50) {
        scoredCandidates.push({
          certId: cert.id,
          score,
          reason: reasons.join('+'),
        });
      }
    }

    if (scoredCandidates.length === 0) continue;
    scoredCandidates.sort((a, b) => b.score - a.score);

    const best = scoredCandidates[0];
    const second = scoredCandidates[1];
    if (second && second.score === best.score) {
      continue; // Ambiguous tie — never auto-link
    }

    linkPair(best.certId, trans.id, best.reason);
  }

  return { peerByStudentId, pairs };
}

export interface StoredStatusWithMeta extends StoredModuleStatusInput {
  studentId: string;
  updatedAt?: string | null;
}

export function isOmittedBaselineNote(notes: string | null | undefined): boolean {
  return (notes ?? '').trim().toLowerCase().startsWith('baseline completed');
}

function getStoredStatusAuthorityRank(entry: StoredStatusWithMeta): number {
  if (
    entry.completionSource === 'manual_override' ||
    entry.completionSource === 'student_verified' ||
    entry.completionSource === 'booking_results'
  ) {
    return 4;
  }
  if (entry.completionSource === 'historical_import') {
    return isOmittedBaselineNote(entry.notes) ? 1 : 3;
  }
  return 2; // 'derived'
}

const STATUS_TIE_PRIORITY: Record<KnecModuleCompletionSource, number> = {
  manual_override: 5,
  student_verified: 4,
  booking_results: 3,
  historical_import: 2,
  derived: 1,
};

function statusValueTieOrder(status: KnecModuleStatus, rank: number): number {
  if (rank >= 4) {
    // Authoritative statuses: completed > resit > booked > pending > exempt
    switch (status) {
      case 'completed':
        return 5;
      case 'resit':
        return 4;
      case 'booked':
        return 3;
      case 'pending':
        return 2;
      default:
        return 1;
    }
  }
  // Explicit historical_import / derived: booked > resit > completed > pending > exempt
  switch (status) {
    case 'booked':
      return 5;
    case 'resit':
      return 4;
    case 'completed':
      return 3;
    case 'pending':
      return 2;
    default:
      return 1;
  }
}

function pickPreferredSharedStatus(
  primary: StoredStatusWithMeta | undefined,
  peer: StoredStatusWithMeta | undefined,
  peerAdmissionNumber: string,
): StoredModuleStatusInput | null {
  if (!primary && !peer) return null;
  if (primary && !peer) return primary;
  if (!primary && peer) {
    return {
      ...peer,
      inheritedFromAdmissionNumber: peerAdmissionNumber,
    };
  }
  if (!primary || !peer) return null;

  const rankPrimary = getStoredStatusAuthorityRank(primary);
  const rankPeer = getStoredStatusAuthorityRank(peer);

  let winner: StoredStatusWithMeta;
  if (rankPrimary !== rankPeer) {
    winner = rankPeer > rankPrimary ? peer : primary;
  } else {
    const timePrimary = primary.updatedAt ? Date.parse(primary.updatedAt) : 0;
    const timePeer = peer.updatedAt ? Date.parse(peer.updatedAt) : 0;
    if (rankPrimary >= 4 && timePrimary !== timePeer) {
      winner = timePeer > timePrimary ? peer : primary;
    } else {
      const valPrimary = statusValueTieOrder(primary.status, rankPrimary);
      const valPeer = statusValueTieOrder(peer.status, rankPeer);
      if (valPrimary !== valPeer) {
        winner = valPeer > valPrimary ? peer : primary;
      } else {
        const srcPrimary = STATUS_TIE_PRIORITY[primary.completionSource] ?? 0;
        const srcPeer = STATUS_TIE_PRIORITY[peer.completionSource] ?? 0;
        winner = srcPeer > srcPrimary ? peer : primary;
      }
    }
  }

  return {
    moduleId: winner.moduleId,
    status: winner.status,
    completionSource: winner.completionSource,
    completedSeriesName: winner.completedSeriesName,
    resitPaperCodes: [...winner.resitPaperCodes],
    notes: winner.notes,
    inheritedFromAdmissionNumber:
      winner.studentId !== primary.studentId ? peerAdmissionNumber : null,
  };
}

/**
 * Unifies stored KNEC module statuses across a student's primary record and their
 * linked CHN/CND <-> DHNT/DNDT peer for shared certificate modules (1905/1, 1905/2).
 */
export function mergeUnifiedStoredStatuses(params: {
  primaryStatuses: StoredStatusWithMeta[];
  peerStatuses: StoredStatusWithMeta[];
  peerAdmissionNumber: string | null;
  sharedModuleIds: Set<string>;
}): StoredModuleStatusInput[] {
  const primaryByMod = new Map(params.primaryStatuses.map((s) => [s.moduleId, s]));
  const peerByMod = new Map(params.peerStatuses.map((s) => [s.moduleId, s]));
  const allModuleIds = new Set([...primaryByMod.keys(), ...peerByMod.keys()]);

  const merged: StoredModuleStatusInput[] = [];
  for (const moduleId of allModuleIds) {
    const primary = primaryByMod.get(moduleId);
    const peer = peerByMod.get(moduleId);

    if (!params.sharedModuleIds.has(moduleId) || !params.peerAdmissionNumber) {
      if (primary) {
        merged.push({
          moduleId: primary.moduleId,
          status: primary.status,
          completionSource: primary.completionSource,
          completedSeriesName: primary.completedSeriesName,
          resitPaperCodes: [...primary.resitPaperCodes],
          notes: primary.notes,
          inheritedFromAdmissionNumber: null,
        });
      }
      continue;
    }

    const chosen = pickPreferredSharedStatus(primary, peer, params.peerAdmissionNumber);
    if (chosen) merged.push(chosen);
  }

  return merged;
}

/**
 * Combines KNEC bookings across a unified CHN/CND <-> DHNT/DNDT pair in chronological
 * descending order without duplicating booking IDs.
 */
export function mergeUnifiedBookings(
  primaryBookings: KnecBookingRecord[],
  peerBookings: KnecBookingRecord[],
): KnecBookingRecord[] {
  const byId = new Map<string, KnecBookingRecord>();
  for (const b of primaryBookings) byId.set(b.id, b);
  for (const b of peerBookings) {
    if (!byId.has(b.id)) byId.set(b.id, b);
  }
  return Array.from(byId.values()).sort(compareKnecSeriesDesc);
}

export function mergeUnifiedKnecIndexNumber(
  primaryIndex: string | null | undefined,
  peerIndex: string | null | undefined,
  bookings: KnecBookingRecord[],
): string | null {
  const p = primaryIndex?.trim();
  if (p) return p;
  const linked = peerIndex?.trim();
  if (linked) return linked;
  return bookings.find((b) => Boolean(b.knecIndexNumber?.trim()))?.knecIndexNumber?.trim() ?? null;
}

export function mergeUnifiedBiodataFields(
  primary: {
    kcseIndexNumber?: string | null;
    nationalIdNumber?: string | null;
    phoneNumber?: string | null;
    birthCertificateEntryNumber?: string | null;
  },
  peer?: {
    kcseIndexNumber?: string | null;
    nationalIdNumber?: string | null;
    phoneNumber?: string | null;
    birthCertificateEntryNumber?: string | null;
  } | null,
) {
  return {
    kcseIndexNumber: primary.kcseIndexNumber?.trim() || peer?.kcseIndexNumber?.trim() || null,
    nationalIdNumber: primary.nationalIdNumber?.trim() || peer?.nationalIdNumber?.trim() || null,
    phoneNumber: primary.phoneNumber?.trim() || peer?.phoneNumber?.trim() || null,
    birthCertificateEntryNumber:
      primary.birthCertificateEntryNumber?.trim() ||
      peer?.birthCertificateEntryNumber?.trim() ||
      null,
  };
}
