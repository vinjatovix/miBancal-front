import { describe, expect, it } from 'vitest';

import {
  buildCropNodeLabel,
  cropNodeStatusModifier
} from '../../../../src/components/beds/layout/cropNodeStatus';
import type {
  CropGrowthStatusView,
  CropPlacementItem
} from '../../../../src/types/PlantInstance/plantPlacementTypes';
import '../../../../src/i18n/messages/beds';

type LabelledCrop = Parameters<typeof buildCropNodeLabel>[0];
type SaveConflictRole = NonNullable<CropPlacementItem['saveConflict']>;

const TODAY = '2027-01-15';
const IN_MARCH = '2027-03-03';

function buildLabelledCrop(
  overrides: Partial<LabelledCrop> = {}
): LabelledCrop {
  return {
    commonName: 'Tomate',
    position: { x: 60.4, y: 39.6 },
    growthStatus: 'planted',
    ...overrides
  };
}

const LIVING_STATUSES: readonly CropGrowthStatusView[] = [
  'seeded',
  'planted',
  'growing'
];

const NOT_LIVING_STATUSES: readonly CropGrowthStatusView[] = [
  'harvested',
  'dead',
  'unknown'
];

describe('cropNodeStatusModifier', () => {
  it.each(LIVING_STATUSES)('adds no modifier to a %s crop', (status) => {
    expect(cropNodeStatusModifier('location-crops-layer', status)).toBe('');
  });

  it.each(NOT_LIVING_STATUSES)(
    'adds the %s node modifier of the given block',
    (status) => {
      expect(cropNodeStatusModifier('location-placement-layer', status)).toBe(
        `location-placement-layer__node--${status}`
      );
    }
  );
});

describe('buildCropNodeLabel', () => {
  it.each(LIVING_STATUSES)(
    'keeps the regular label with rounded coordinates for a %s crop',
    (growthStatus) => {
      expect(
        buildCropNodeLabel(buildLabelledCrop({ growthStatus }), TODAY)
      ).toBe('Tomate en 60, 40 centímetros');
    }
  );

  it.each<[CropGrowthStatusView, string]>([
    [
      'harvested',
      'Tomate, Cosechado (cultivo terminado), en 60, 40 centímetros'
    ],
    ['dead', 'Tomate, Muerto, en 60, 40 centímetros'],
    ['unknown', 'Tomate, No disponible, en 60, 40 centímetros']
  ])('names the %s status in the label', (growthStatus, expected) => {
    expect(buildCropNodeLabel(buildLabelledCrop({ growthStatus }), TODAY)).toBe(
      expected
    );
  });

  it.each<[SaveConflictRole, string]>([
    ['offending', 'Tomate, en 60, 40 centímetros, impide guardar'],
    [
      'colliding',
      'Tomate, en 60, 40 centímetros, choca con un cultivo que impide guardar'
    ]
  ])(
    'keeps the %s conflict label for a living crop',
    (saveConflict, expected) => {
      expect(
        buildCropNodeLabel(buildLabelledCrop({ saveConflict }), TODAY)
      ).toBe(expected);
    }
  );

  it.each<[SaveConflictRole, CropGrowthStatusView, string]>([
    [
      'offending',
      'dead',
      'Tomate, Muerto, en 60, 40 centímetros, impide guardar'
    ],
    [
      'offending',
      'unknown',
      'Tomate, No disponible, en 60, 40 centímetros, impide guardar'
    ],
    [
      'colliding',
      'harvested',
      'Tomate, Cosechado (cultivo terminado), en 60, 40 centímetros, choca con un cultivo que impide guardar'
    ]
  ])(
    'names the status in the %s conflict label of a %s crop',
    (saveConflict, growthStatus, expected) => {
      expect(
        buildCropNodeLabel(
          buildLabelledCrop({ saveConflict, growthStatus }),
          TODAY
        )
      ).toBe(expected);
    }
  );

  it.each([
    [IN_MARCH, 'Tomate en 60, 40 centímetros. Prevista para el 3 de marzo'],
    [
      '2028-03-03',
      'Tomate en 60, 40 centímetros. Prevista para el 3 de marzo de 2028'
    ]
  ])('ends with the day of a crop planned for %s', (enteredAt, expected) => {
    expect(buildCropNodeLabel(buildLabelledCrop({ enteredAt }), TODAY)).toBe(
      expected
    );
  });

  it('keeps the conflict warning of a planned crop', () => {
    const crop = buildLabelledCrop({
      enteredAt: IN_MARCH,
      saveConflict: 'offending'
    });

    expect(buildCropNodeLabel(crop, TODAY)).toBe(
      'Tomate, en 60, 40 centímetros, impide guardar. Prevista para el 3 de marzo'
    );
  });
});
