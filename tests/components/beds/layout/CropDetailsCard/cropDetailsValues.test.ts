import { describe, expect, it } from 'vitest';

import { sharedText } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsValues';

describe('sharedText', () => {
  it.each([
    ['the day of a single crop', ['2026-12-04'], '2026-12-04'],
    ['the lot that every crop has', ['lot-1', 'lot-1'], 'lot-1'],
    ['the variety that every crop has', ['Raf', 'Raf', 'Raf'], 'Raf'],
    ['an empty text when no crop has notes', [null, null], ''],
    ['an empty text without crops', [], '']
  ])('returns %s', (_, values, value) => {
    expect(sharedText(values)).toEqual({ value, isMixed: false });
  });

  it.each([
    ['the last day differs', ['2026-12-04', '2026-12-04', '2026-12-05']],
    ['only the first crop has a lot', ['lot-1', null]],
    ['only the last crop has notes', [null, 'Junto al muro']]
  ])('reports several values when %s', (_, values) => {
    expect(sharedText(values)).toEqual({ value: '', isMixed: true });
  });
});
