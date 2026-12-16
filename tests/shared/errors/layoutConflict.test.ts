import { describe, expect, it } from 'vitest';

import { parseLayoutConflict } from '../../../src/shared/errors/layoutConflict';

const BED_A = '22222222-2222-4222-8222-222222222221';
const BED_B = '22222222-2222-4222-8222-222222222222';
const GH_A = '66666666-6666-4666-8666-666666666661';
const GH_B = '66666666-6666-4666-8666-666666666662';

describe('parseLayoutConflict', () => {
  it('reads both beds of a bedOverlap', () => {
    const conflict = parseLayoutConflict({
      conflictType: 'bedOverlap',
      bedId: BED_A,
      otherBedId: BED_B
    });

    expect(conflict).toEqual({
      cause: 'bedOverlap',
      bedId: BED_A,
      otherBedId: BED_B
    });
  });

  it('reads both greenhouses of a greenhouseOverlap', () => {
    const conflict = parseLayoutConflict({
      conflictType: 'greenhouseOverlap',
      greenhouseId: GH_A,
      otherGreenhouseId: GH_B
    });

    expect(conflict).toEqual({
      cause: 'greenhouseOverlap',
      greenhouseId: GH_A,
      otherGreenhouseId: GH_B
    });
  });

  it.each(['structureBoundary', 'greenhouseEnvironment'] as const)(
    'reads the bed and the greenhouse of a %s',
    (conflictType) => {
      const conflict = parseLayoutConflict({
        conflictType,
        bedId: BED_A,
        greenhouseId: GH_A
      });

      expect(conflict).toEqual({
        cause: conflictType,
        bedId: BED_A,
        greenhouseId: GH_A
      });
    }
  );

  it('reads a concurrentModification', () => {
    expect(
      parseLayoutConflict({ conflictType: 'concurrentModification' })
    ).toEqual({ cause: 'concurrentModification' });
  });

  it.each([
    ['an unknown conflictType', { conflictType: 'somethingNew' }],
    ['no conflictType', { bedId: BED_A }],
    ['no errors', undefined]
  ])('gives general with %s', (_case, errors) => {
    expect(parseLayoutConflict(errors).cause).toBe('general');
  });

  it('takes no id from a message key holding a UUID', () => {
    const conflict = parseLayoutConflict({
      conflictType: 'bedOverlap',
      message: `Bed ${BED_A} overlaps bed ${BED_B}`
    });

    expect(conflict).toEqual({ cause: 'bedOverlap' });
  });
});
