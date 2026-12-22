import { describe, expect, it } from 'vitest';
import {
  hashExternalTrainerCode,
  hashLegacySha256,
  verifyExternalTrainerCredential,
} from '@/features/trainer-access/external-trainer-credential';

describe('external trainer credential hashing and verification', () => {
  it('verifies salted scrypt hashes and rejects wrong codes', () => {
    const hash = hashExternalTrainerCode('482910');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(verifyExternalTrainerCredential('482910', hash)).toBe(true);
    expect(verifyExternalTrainerCredential('482911', hash)).toBe(false);
    expect(verifyExternalTrainerCredential('', hash)).toBe(false);
  });

  it('produces different salted hashes for the same code', () => {
    const hashA = hashExternalTrainerCode('123456');
    const hashB = hashExternalTrainerCode('123456');
    expect(hashA).not.toBe(hashB);
    expect(verifyExternalTrainerCredential('123456', hashA)).toBe(true);
    expect(verifyExternalTrainerCredential('123456', hashB)).toBe(true);
  });

  it('verifies legacy SHA-256 staff numbers with exact uppercase matching', () => {
    const hash = hashLegacySha256('ICM/PN194');
    expect(verifyExternalTrainerCredential('ICM/PN194', hash)).toBe(true);
    expect(verifyExternalTrainerCredential('icm/pn194', hash)).toBe(false);
    expect(verifyExternalTrainerCredential('ICM/PN195', hash)).toBe(false);
  });

  it('rejects malformed stored hashes safely', () => {
    expect(verifyExternalTrainerCredential('123456', 'not-a-hash')).toBe(false);
    expect(verifyExternalTrainerCredential('123456', 'scrypt$bad')).toBe(false);
  });
});
