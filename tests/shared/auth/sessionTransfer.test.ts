import { beforeEach, describe, expect, it, vi } from 'vitest';

import { purgeLegacySessionTransferEntries } from '../../../src/shared/auth/sessionTransfer';

describe('purgeLegacySessionTransferEntries', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('removes every leftover session transfer entry', () => {
    localStorage.setItem('session_transfer_a', '{"token":"x","expiresAt":1}');
    localStorage.setItem('session_transfer_b', '{"token":"y","expiresAt":2}');

    purgeLegacySessionTransferEntries();

    expect(localStorage.getItem('session_transfer_a')).toBeNull();
    expect(localStorage.getItem('session_transfer_b')).toBeNull();
  });

  it('keeps unrelated entries untouched', () => {
    localStorage.setItem('auth_token', 'token');
    localStorage.setItem('agro_theme', 'light');
    localStorage.setItem('session_transfer_a', '{}');

    purgeLegacySessionTransferEntries();

    expect(localStorage.getItem('auth_token')).toBe('token');
    expect(localStorage.getItem('agro_theme')).toBe('light');
    expect(localStorage).toHaveLength(2);
  });

  it('swallows storage access errors', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    localStorage.setItem('session_transfer_a', '{}');

    expect(() => purgeLegacySessionTransferEntries()).not.toThrow();
  });
});
