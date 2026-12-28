import { describe, expect, it } from 'vitest';

import {
  DELETED_ACCOUNT_HOLDER,
  SYSTEM_ACCOUNT_HOLDER,
  personName,
  sharedBadge
} from '../../../src/shared/utils/gardenSharing';

describe('gardenSharing', () => {
  describe('personName', () => {
    it('returns the username when it is a regular user', () => {
      expect(personName('Lucía')).toBe('Lucía');
    });

    it('translates deleted-account-holder to una cuenta borrada', () => {
      expect(personName(DELETED_ACCOUNT_HOLDER)).toBe('una cuenta borrada');
    });

    it('returns undefined for system or empty', () => {
      expect(personName(SYSTEM_ACCOUNT_HOLDER)).toBeUndefined();
      expect(personName()).toBeUndefined();
      expect(personName(null)).toBeUndefined();
    });
  });

  describe('sharedBadge', () => {
    it('returns Compartido por {dueña} when owner is known', () => {
      expect(sharedBadge('Lucía')).toBe('Compartido por Lucía');
    });

    it('returns Compartido when owner is missing or unknown', () => {
      expect(sharedBadge()).toBe('Compartido');
      expect(sharedBadge(null)).toBe('Compartido');
    });

    it('returns Compartido por una cuenta borrada when owner is deleted-account-holder', () => {
      expect(sharedBadge(DELETED_ACCOUNT_HOLDER)).toBe(
        'Compartido por una cuenta borrada'
      );
    });
  });
});
