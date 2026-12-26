import { describe, expect, it } from 'vitest';

import {
  seedLotBlockReason,
  seedlingBlockReason
} from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsBlocks';

function crop(plantId: string, holeId: string | null = null) {
  return { crop: { plantId }, details: { holeId } };
}

describe('seedLotBlockReason', () => {
  it.each([
    ['no crops', []],
    ['one crop', [crop('tomato')]],
    ['several crops of the same plant', [crop('tomato'), crop('tomato')]]
  ])('allows a seed lot for %s', (_, crops) => {
    expect(seedLotBlockReason(crops, false)).toBeUndefined();
  });

  it.each([true, false])(
    'asks for crops of the same plant, with seedlings: %s',
    (hasSeedlings) => {
      expect(
        seedLotBlockReason([crop('tomato'), crop('lettuce')], hasSeedlings)
      ).toBe('Elige cultivos de la misma planta para cambiar el lote');
    }
  );

  it('refuses a seed lot when any crop is a bought seedling', () => {
    expect(seedLotBlockReason([crop('tomato'), crop('tomato')], true)).toBe(
      'Un plantón de vivero no lleva lote de semillas'
    );
  });
});

describe('seedlingBlockReason', () => {
  it('allows the mark for crops that were not sown in a hole', () => {
    expect(
      seedlingBlockReason([crop('tomato'), crop('lettuce')])
    ).toBeUndefined();
  });

  it('refuses the mark when any crop was sown in a hole', () => {
    expect(
      seedlingBlockReason([crop('tomato'), crop('tomato', 'hole-1')])
    ).toBe('Una semilla de un golpe no puede ser un plantón de vivero');
  });
});
