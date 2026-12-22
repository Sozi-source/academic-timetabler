import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SCRYPT_PREFIX = 'scrypt$';
const SCRYPT_KEYLEN = 64;

/**
 * Hash a trainer-chosen 6+ digit access code with a unique random salt via scrypt.
 * Prevents rainbow-table attacks on numeric codes.
 */
export function hashExternalTrainerCode(code: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(code, salt, SCRYPT_KEYLEN).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

/**
 * Hash an initial default credential (exact uppercase staff number or legacy 8-digit PIN)
 * with SHA-256 to match SQL-seeded hashes.
 */
export function hashLegacySha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/**
 * Timing-safe credential check supporting both:
 * - salted scrypt hashes (`scrypt$<saltHex>$<derivedHex>`)
 * - initial SHA-256 hex digests (seeded staff numbers and admin-issued 8-digit PINs)
 */
export function verifyExternalTrainerCredential(input: string, storedHash: string): boolean {
  if (!input || !storedHash) return false;

  if (storedHash.startsWith(SCRYPT_PREFIX)) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex || !/^[0-9a-f]+$/i.test(expectedHex)) return false;
    const derived = scryptSync(input, salt, SCRYPT_KEYLEN);
    const expected = Buffer.from(expectedHex, 'hex');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  }

  if (!/^[0-9a-f]{64}$/i.test(storedHash)) return false;
  const candidate = Buffer.from(hashLegacySha256(input), 'hex');
  const expected = Buffer.from(storedHash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}
