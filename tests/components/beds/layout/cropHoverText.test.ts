import { describe, expect, it } from 'vitest';

import {
  cropHoverText,
  holeHoverText
} from '../../../../src/components/beds/layout/cropHoverText';
import { groupHoleMarks } from '../../../../src/shared/utils/sowingHole/holeMarks';
import { SEEDBED_TYPE } from '../../../../src/types/Bed/Bed';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import '../../../../src/i18n/messages/beds';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2027-03-01';
const PLANNED_DAY = '2027-03-03';
const GARLIC = { commonName: 'Ajo' } as const;

type Overrides = Partial<CropPlacementItem>;

function looseText(overrides: Overrides, bedType?: typeof SEEDBED_TYPE) {
  return cropHoverText(buildCropPlacementItem(overrides), TODAY, bedType);
}

function holeText(...seeds: readonly Overrides[]) {
  const { marks } = groupHoleMarks(
    seeds.map((seed, index) =>
      buildCropPlacementItem({
        id: `seed-${index}`,
        commonName: 'Lechuga',
        holeId: 'hole-1',
        ...seed
      })
    )
  );
  return holeHoverText(marks[0], TODAY);
}

describe('cropHoverText', () => {
  it.each<[string, Overrides, string]>([
    ['a living crop', {}, 'Tomate'],
    ['a lowercase name', { commonName: 'tomate' }, 'Tomate'],
    [
      'a harvested crop',
      { growthStatus: 'harvested' },
      'Tomate · Cosechado, sigue ocupando sitio'
    ],
    [
      'a dead crop',
      { growthStatus: 'dead' },
      'Tomate · Muerto, sigue ocupando sitio'
    ],
    [
      'a crop with an unknown status',
      { growthStatus: 'unknown' },
      'Tomate · Estado no disponible'
    ],
    [
      'a planned crop',
      { ...GARLIC, enteredAt: PLANNED_DAY },
      'Ajo · Prevista para el 3 de marzo'
    ],
    ['a new crop', { ...GARLIC, isNew: true }, 'Ajo · Sin guardar'],
    [
      'a crop that has just got a place',
      { ...GARLIC, isJustPlaced: true },
      'Ajo · Sin guardar'
    ],
    ['a moved crop', { ...GARLIC, hasMoved: true }, 'Ajo'],
    [
      'a new planned crop',
      { ...GARLIC, isNew: true, sownAt: PLANNED_DAY },
      'Ajo · Sin guardar. Prevista para el 3 de marzo'
    ],
    [
      'a new harvested crop',
      { isNew: true, growthStatus: 'harvested' },
      'Tomate · Cosechado, sigue ocupando sitio'
    ]
  ])('describes %s', (_case, overrides, expected) => {
    expect(looseText(overrides)).toBe(expected);
  });

  it('leaves out the space in a seedbed', () => {
    expect(
      looseText(
        { commonName: 'Lechuga', growthStatus: 'harvested' },
        SEEDBED_TYPE
      )
    ).toBe('Lechuga · Cosechado');
  });
});

describe('holeHoverText', () => {
  const unsaved = { isNew: true } as const;
  const harvested = { growthStatus: 'harvested' } as const;
  const planned = { enteredAt: PLANNED_DAY } as const;

  it.each<[string, readonly Overrides[], string]>([
    ['one seed', [{}], 'Lechuga · Golpe de 1 semilla'],
    ['living seeds', [{}, {}, {}], 'Lechuga · Golpe de 3 semillas'],
    [
      'living seeds at different stages',
      [{ growthStatus: 'seeded' }, { growthStatus: 'growing' }],
      'Lechuga · Golpe de 2 semillas'
    ],
    [
      'unsaved seeds',
      [unsaved, unsaved, unsaved],
      'Lechuga · Golpe de 3 semillas, sin guardar'
    ],
    ['seeds saved in part', [unsaved, {}], 'Lechuga · Golpe de 2 semillas'],
    [
      'planned seeds',
      [planned, planned, planned],
      'Lechuga · Golpe de 3 semillas. Prevista para el 3 de marzo'
    ],
    [
      'unsaved planned seeds',
      [
        { ...unsaved, ...planned },
        { ...unsaved, ...planned }
      ],
      'Lechuga · Golpe de 2 semillas, sin guardar. Prevista para el 3 de marzo'
    ],
    [
      'harvested seeds',
      [harvested, harvested, harvested],
      'Lechuga · Golpe de 3 semillas, cosechado'
    ],
    [
      'unsaved harvested seeds',
      [
        { ...unsaved, ...harvested },
        { ...unsaved, ...harvested }
      ],
      'Lechuga · Golpe de 2 semillas, cosechado'
    ],
    [
      'a harvested seed and a living one',
      [harvested, {}],
      'Lechuga · Golpe de 2 semillas'
    ],
    [
      'a harvested seed and a dead one',
      [harvested, { growthStatus: 'dead' }],
      'Lechuga · Golpe de 2 semillas'
    ]
  ])('describes a hole of %s', (_case, seeds, expected) => {
    expect(holeText(...seeds)).toBe(expected);
  });
});
