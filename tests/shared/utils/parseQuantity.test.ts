import { describe, expect, it } from 'vitest';

import { parseQuantity } from '../../../src/shared/utils/parseQuantity';

describe('parseQuantity', () => {
  it.each([
    ['0,5', 0.5],
    ['0.5', 0.5],
    ['800', 800],
    ['0.125', 0.125],
    ['1.25', 1.25],
    ['1,250', 1.25],
    [' 12,5 ', 12.5]
  ])('reads %s as %d', (text, value) => {
    expect(parseQuantity(text)).toEqual({ status: 'valid', value });
  });

  it.each(['', '   '])('reads «%s» as absent', (text) => {
    expect(parseQuantity(text)).toEqual({ status: 'absent' });
  });

  it.each(['0', '-1', 'abc', '1e3', '0,0', '1,2,3'])('rejects %s', (text) => {
    expect(parseQuantity(text)).toEqual({
      status: 'invalid',
      error: 'invalidQuantity'
    });
  });

  it('rejects a number too big to be finite', () => {
    const tooBig = '9'.repeat(400);

    const parsed = parseQuantity(tooBig);

    expect(parsed).toEqual({ status: 'invalid', error: 'invalidQuantity' });
  });

  it.each(['1.000', '1.250', '12.500,5', '1.000.000'])(
    'rejects the thousands separator of %s',
    (text) => {
      expect(parseQuantity(text)).toEqual({
        status: 'invalid',
        error: 'thousandsSeparator'
      });
    }
  );
});
