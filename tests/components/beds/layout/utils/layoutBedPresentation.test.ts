import { describe, expect, it } from 'vitest';

import { withUnplacedCount } from '../../../../../src/components/beds/layout/utils/layoutBedPresentation';

describe('withUnplacedCount', () => {
  it('adds the unplaced crops count to the label', () => {
    expect(withUnplacedCount('Bancal 1', 2)).toBe('Bancal 1 · 2 sin sitio');
  });

  it('keeps the label without unplaced crops', () => {
    expect(withUnplacedCount('Bancal 1', 0)).toBe('Bancal 1');
  });
});
