import { describe, expect, it } from 'vitest';

import { visibleViewBox } from '../../../../../src/components/beds/layout/utils/visibleViewBox';

describe('visibleViewBox', () => {
  it('returns the whole view box without zoom or pan', () => {
    expect(visibleViewBox('0 0 1000 800', { zoom: 1, panX: 0, panY: 0 })).toBe(
      '0 0 1000 800'
    );
  });

  it('shrinks around the centre when zoomed in', () => {
    expect(visibleViewBox('0 0 1000 800', { zoom: 2, panX: 0, panY: 0 })).toBe(
      '250 200 500 400'
    );
  });

  it('moves the other way when the content is panned', () => {
    expect(
      visibleViewBox('0 0 1000 800', { zoom: 2, panX: 200, panY: -100 })
    ).toBe('150 250 500 400');
  });

  it('keeps an unreadable view box as it is', () => {
    expect(visibleViewBox('nope', { zoom: 2, panX: 0, panY: 0 })).toBe('nope');
  });
});
