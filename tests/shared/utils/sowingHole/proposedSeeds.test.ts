import { describe, expect, it } from 'vitest';

import {
  parseSeedsPerHole,
  proposedSeedsPerHole
} from '../../../../src/shared/utils/sowingHole/proposedSeeds';

describe('proposedSeedsPerHole', () => {
  it.each([
    [3, 3],
    [30, 20],
    [0, 1]
  ])('returns %i when min is %i', (min, expected) => {
    const plant = {
      phenology: {
        sowing: {
          seedsPerHole: { min }
        }
      }
    };

    const result = proposedSeedsPerHole(plant);

    expect(result).toBe(expected);
  });

  it.each([
    ['undefined plant', undefined],
    ['empty object', {}],
    ['no sowing in phenology', { phenology: {} }],
    ['no seedsPerHole in sowing', { phenology: { sowing: {} } }],
    ['no min in seedsPerHole', { phenology: { sowing: { seedsPerHole: {} } } }]
  ])('proposes 1 when %s', (_label, plant) => {
    const result = proposedSeedsPerHole(plant);

    expect(result).toBe(1);
  });
});

describe('parseSeedsPerHole', () => {
  it.each([
    ['1', 1],
    ['3', 3],
    ['20', 20],
    [1, 1],
    [5, 5],
    [20, 20]
  ])('parses valid input %s as integer %d', (input, expected) => {
    const result = parseSeedsPerHole(input);

    expect(result).toBe(expected);
  });

  it.each([
    ['empty string', ''],
    ['whitespace', '   '],
    ['zero', '0'],
    ['negative', '-1'],
    ['above 20', '21'],
    ['far above 20', '100'],
    ['decimal string', '2.5'],
    ['decimal number', 2.5],
    ['non-numeric', 'abc'],
    ['number zero', 0],
    ['number 21', 21]
  ])('returns null for invalid input %s (%s)', (_label, input) => {
    const result = parseSeedsPerHole(input);

    expect(result).toBeNull();
  });
});
