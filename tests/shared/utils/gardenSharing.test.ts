import { describe, expect, it } from 'vitest';

import {
  DELETED_ACCOUNT_HOLDER,
  SYSTEM_ACCOUNT_HOLDER,
  formatSharedBedOption,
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

  describe('formatSharedBedOption', () => {
    const BASE_BED = {
      id: 'b-1',
      name: 'Bancal 1',
      locationName: 'Huerto'
    };

    it('returns base text for an owned bed', () => {
      expect(
        formatSharedBedOption({
          ...BASE_BED,
          permission: 'owner'
        })
      ).toBe('Bancal 1 · Huerto');
    });

    it('appends owner name for a shared bed with known owner', () => {
      expect(
        formatSharedBedOption({
          ...BASE_BED,
          permission: 'editor',
          ownerUsername: 'ana'
        })
      ).toBe('Bancal 1 · Huerto (ana)');
    });

    it('appends Compartido for a shared bed without owner', () => {
      expect(
        formatSharedBedOption({
          ...BASE_BED,
          permission: 'editor',
          ownerUsername: undefined
        })
      ).toBe('Bancal 1 · Huerto (Compartido)');
    });

    it('appends una cuenta borrada for a shared bed with deleted account owner', () => {
      expect(
        formatSharedBedOption({
          ...BASE_BED,
          permission: 'editor',
          ownerUsername: DELETED_ACCOUNT_HOLDER
        })
      ).toBe('Bancal 1 · Huerto (una cuenta borrada)');
    });
  });
});
