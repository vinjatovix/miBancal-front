import { describe, expect, it } from 'vitest';

import {
  originBlockReason,
  originOptionBlocks,
  seedLotBlockReason
} from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsBlocks';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import { ORIGIN_TEXTS } from '../../../../test-utils/cropOriginField';

function crop(plantId: string, holeId: string | null = null) {
  return { crop: { plantId }, details: buildCropDetails({ holeId }) };
}

function receivedCrop(plantId: string) {
  return {
    crop: { plantId },
    details: buildCropDetails({ arrival: { arrivedAt: '2026-05-12' } })
  };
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

  it.each(['tomato', 'lettuce'])(
    'refuses a seed lot when a received %s is among the crops',
    (plantId) => {
      expect(
        seedLotBlockReason([crop('tomato'), receivedCrop(plantId)], true)
      ).toBe('Un cultivo recibido no lleva lote de semillas');
    }
  );
});

describe('originBlockReason', () => {
  it('allows the question for crops of this garden', () => {
    expect(
      originBlockReason([crop('tomato'), crop('tomato', 'hole-1')])
    ).toBeUndefined();
  });

  it('blocks the question when any crop was received', () => {
    expect(originBlockReason([crop('tomato'), receivedCrop('tomato')])).toBe(
      ORIGIN_TEXTS.blockedArrival
    );
  });
});

describe('originOptionBlocks', () => {
  const { blockedHole: HOLE_BLOCK, blockedFuture: FUTURE_BLOCK } = ORIGIN_TEXTS;

  it.each([
    [false, false, {}],
    [true, false, { boughtSeedling: HOLE_BLOCK }],
    [false, true, { seed: FUTURE_BLOCK }],
    [true, true, { boughtSeedling: HOLE_BLOCK, seed: FUTURE_BLOCK }]
  ])(
    'with a seed of a hole: %s, and a future sowing: %s',
    (hasSeedOfHole, hasFutureSowing, blocks) => {
      expect(originOptionBlocks({ hasSeedOfHole, hasFutureSowing })).toEqual(
        blocks
      );
    }
  );
});
