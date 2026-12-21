import { describe, expect, it } from 'vitest';

import { t } from '../../src/i18n/core/t';
import '../../src/i18n/messages/transplant';

describe('transplant dictionary keys', () => {
  it.each([
    [
      'transplant.block.unsaved',
      undefined,
      'Guarda o descarta los cambios antes de trasplantar'
    ],
    [
      'transplant.block.no_candidates',
      undefined,
      'Selecciona al menos un cultivo vivo que ya esté en su bancal'
    ],
    [
      'transplant.toast.success',
      { count: 3, bed: 'Bancal 1' },
      '3 cultivos trasplantados a Bancal 1'
    ],
    [
      'transplant.unplaced.duplicate_blocked',
      undefined,
      'Coloca los cultivos sin sitio antes de duplicarlos'
    ]
  ] as const)('translates %s', (key, params, expected) => {
    const result = t(key, params);

    expect(result).toBe(expected);
  });
});
