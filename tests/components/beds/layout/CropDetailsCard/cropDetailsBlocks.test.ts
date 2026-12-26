import { describe, expect, it } from 'vitest';

import { seedLotBlockReason } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsBlocks';

function crop(plantId: string, plantedAt: string | null = null) {
  return { crop: { plantId }, details: { plantedAt } };
}

describe('seedLotBlockReason', () => {
  it.each([
    ['no crops', []],
    ['one crop', [crop('tomato')]],
    ['several crops of the same plant', [crop('tomato'), crop('tomato')]]
  ])('allows a seed lot for %s', (_, crops) => {
    expect(seedLotBlockReason(crops)).toBeUndefined();
  });

  it('asks for crops of the same plant', () => {
    expect(seedLotBlockReason([crop('tomato'), crop('lettuce')])).toBe(
      'Elige cultivos de la misma planta para cambiar el lote'
    );
  });

  it('refuses a seed lot when any crop was bought as a seedling', () => {
    expect(
      seedLotBlockReason([crop('tomato'), crop('tomato', '2026-12-04')])
    ).toBe('Un plantón de vivero no lleva lote de semillas');
  });
});
