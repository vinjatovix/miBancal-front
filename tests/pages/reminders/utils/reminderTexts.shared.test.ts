import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/journal';
import '../../../../src/i18n/messages/reminders';
import { bedOptionLabel } from '../../../../src/pages/reminders/utils/reminderTexts';
import { DELETED_ACCOUNT_HOLDER } from '../../../../src/shared/utils/gardenSharing';

describe('reminderTexts (shared bed option label)', () => {
  it('formats an owned bed as {bed} · {location}', () => {
    expect(
      bedOptionLabel({
        id: 'b-1',
        name: 'Bancal 1',
        locationName: 'Huerto',
        permission: 'owner'
      })
    ).toBe('Bancal 1 · Huerto');
  });

  it('formats a shared bed with known owner as {bed} · {location} ({owner})', () => {
    expect(
      bedOptionLabel({
        id: 'b-1',
        name: 'Bancal 1',
        locationName: 'Huerto',
        permission: 'editor',
        ownerUsername: 'ana'
      })
    ).toBe('Bancal 1 · Huerto (ana)');
  });

  it('formats a shared bed without owner as {bed} · {location} (Compartido)', () => {
    expect(
      bedOptionLabel({
        id: 'b-1',
        name: 'Bancal 1',
        locationName: 'Huerto',
        permission: 'editor'
      })
    ).toBe('Bancal 1 · Huerto (Compartido)');
  });

  it('formats a shared bed with deleted account owner as {bed} · {location} (una cuenta borrada)', () => {
    expect(
      bedOptionLabel({
        id: 'b-1',
        name: 'Bancal 1',
        locationName: 'Huerto',
        permission: 'editor',
        ownerUsername: DELETED_ACCOUNT_HOLDER
      })
    ).toBe('Bancal 1 · Huerto (una cuenta borrada)');
  });
});
