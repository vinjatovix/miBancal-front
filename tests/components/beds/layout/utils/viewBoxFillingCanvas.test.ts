import { describe, expect, it } from 'vitest';

import { viewBoxFillingCanvas } from '../../../../../src/components/beds/layout/utils/viewBoxFillingCanvas';

describe('viewBoxFillingCanvas', () => {
  it.each([
    ['a tall canvas', { width: 100, height: 200 }, '0 -50 100 200'],
    ['a wide canvas', { width: 300, height: 100 }, '-100 0 300 100'],
    ['a canvas of the same shape', { width: 50, height: 50 }, '0 0 100 100']
  ])('adds the margin seen around the plan in %s', (_name, size, expected) => {
    expect(viewBoxFillingCanvas('0 0 100 100', size)).toBe(expected);
  });

  it('keeps the centre of a plan that does not start at zero', () => {
    expect(
      viewBoxFillingCanvas('10 20 100 100', { width: 100, height: 200 })
    ).toBe('10 -30 100 200');
  });

  it('keeps the plan when the canvas has no size yet', () => {
    expect(viewBoxFillingCanvas('0 0 100 100', { width: 0, height: 0 })).toBe(
      '0 0 100 100'
    );
  });
});
