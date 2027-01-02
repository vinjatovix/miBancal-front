import { describe, expect, it } from 'vitest';

import { extendPlantNumbers } from '../../../src/shared/utils/plantNumbers';

const NO_NUMBERS: ReadonlyMap<string, number> = new Map();

describe('extendPlantNumbers', () => {
  it('numbers the plants from the oldest in the garden to the newest', () => {
    const numbers = extendPlantNumbers(NO_NUMBERS, [
      { plantId: 'lettuce', enteredAt: '2026-11-02' },
      { plantId: 'garlic', enteredAt: '2026-10-01' },
      { plantId: 'lettuce', enteredAt: '2026-09-01' }
    ]);

    expect([...numbers]).toEqual([
      ['lettuce', 1],
      ['garlic', 2]
    ]);
  });

  it('breaks a tie of days the same way whatever the order of the crops', () => {
    const crops = [
      { plantId: 'b', enteredAt: '2026-11-02' },
      { plantId: 'a', enteredAt: '2026-11-02' }
    ];

    expect(extendPlantNumbers(NO_NUMBERS, crops)).toEqual(
      extendPlantNumbers(NO_NUMBERS, [...crops].reverse())
    );
  });

  it('keeps the numbers already given and adds the next ones', () => {
    const given = new Map([
      ['lettuce', 1],
      ['garlic', 4]
    ]);

    const numbers = extendPlantNumbers(given, [
      { plantId: 'tomato', enteredAt: '2020-01-01' },
      { plantId: 'lettuce', enteredAt: '2026-11-02' }
    ]);

    expect(numbers.get('lettuce')).toBe(1);
    expect(numbers.get('garlic')).toBe(4);
    expect(numbers.get('tomato')).toBe(5);
  });

  it('returns the same numbers when no plant is new', () => {
    const given = new Map([['lettuce', 1]]);

    expect(extendPlantNumbers(given, [{ plantId: 'lettuce' }])).toBe(given);
  });

  it('leaves the plants without a day for the end', () => {
    const numbers = extendPlantNumbers(NO_NUMBERS, [
      { plantId: 'a' },
      { plantId: 'b', enteredAt: '2026-11-02' }
    ]);

    expect(numbers.get('a')).toBe(2);
  });
});
