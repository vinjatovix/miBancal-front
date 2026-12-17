import { describe, expect, it } from 'vitest';

import {
  type AddMenuBlockInput,
  addMenuBlockedKey
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/addMenuBlock';

describe('addMenuBlockedKey', () => {
  it.each([
    [
      { isSavingPosition: true, hasPositionChanges: true },
      'bed.layout.add_menu.disabled_saving'
    ],
    [
      { isSavingPosition: true, hasPositionChanges: false },
      'bed.layout.add_menu.disabled_saving'
    ],
    [
      { isSavingPosition: false, hasPositionChanges: true },
      'bed.layout.add_menu.disabled_dirty'
    ],
    [{ isSavingPosition: false, hasPositionChanges: false }, null]
  ] as const)(
    'returns %s for input %o',
    (input: AddMenuBlockInput, expectedKey) => {
      const result = addMenuBlockedKey(input);

      expect(result).toBe(expectedKey);
    }
  );
});
