import { describe, expect, it } from 'vitest';

import {
  buildGardenIndex,
  cropGroupKey,
  groupCropsByPlant,
  toBedOption
} from '../../../src/shared/utils/gardenLookup';
import { buildBed } from '../../fixtures/beds/buildBed';
import { buildPlantLayoutInfo } from '../../fixtures/plants/buildPlantLayoutInfo';
import { buildCropOption } from '../../fixtures/reminders/buildCropOption';
import {
  buildGardenCrop,
  LETTUCE_PLANT_ID,
  TOMATO_PLANT_ID
} from '../../fixtures/reminders/buildGardenBed';
import { REMINDER_BED_ID } from '../../fixtures/reminders/buildReminder';

const PLANTS = new Map([
  [
    TOMATO_PLANT_ID,
    buildPlantLayoutInfo({ id: TOMATO_PLANT_ID, primaryName: 'tomate' })
  ]
]);

describe('buildGardenIndex', () => {
  it('sorts the beds by location and then by name', () => {
    const beds = [
      buildBed({ id: 'c', name: 'Sur', location: { id: 'l2', name: 'Villa' } }),
      buildBed({ id: 'b', name: 'Sur', location: { id: 'l1', name: 'Casa' } }),
      buildBed({ id: 'a', name: 'Este', location: { id: 'l1', name: 'Casa' } }),
      buildBed({ id: 'd', name: 'Balcón', location: null })
    ];

    const index = buildGardenIndex(beds, [], PLANTS);

    expect(index.beds.map((bed) => bed.id)).toEqual(['d', 'a', 'b', 'c']);
    expect(index.bedsById.get('a')?.locationName).toBe('Casa');
  });

  it('leaves deleted beds out', () => {
    const index = buildGardenIndex(
      [buildBed({ id: 'kept' }), buildBed({ id: 'gone', deleted: true })],
      [],
      PLANTS
    );

    expect([...index.bedsById.keys()]).toEqual(['kept']);
  });

  it('carries permission and ownerUsername on BedOption', () => {
    const bed = buildBed({
      id: 'shared-bed',
      name: 'Bancal Compartido',
      permission: 'editor' as const
    });

    const option = toBedOption(bed, 'lucia');

    expect(option).toMatchObject({
      id: 'shared-bed',
      name: 'Bancal Compartido',
      permission: 'editor',
      ownerUsername: 'lucia'
    });
  });

  it('names each crop after its plant and groups only the living ones', () => {
    const living = buildGardenCrop({ id: 'living', variety: '  ' });
    const harvested = buildGardenCrop({
      id: 'harvested',
      growthStatus: 'harvested'
    });

    const index = buildGardenIndex([buildBed()], [living, harvested], PLANTS);

    expect(index.cropsById.get('living')).toMatchObject({
      plantName: 'tomate',
      variety: undefined,
      isLiving: true
    });
    expect(index.cropsById.get('harvested')?.isLiving).toBe(false);
    expect(
      index.livingCropGroupsByBed
        .get(REMINDER_BED_ID)
        ?.flatMap((group) => group.crops.map((crop) => crop.id))
    ).toEqual(['living']);
  });

  it('groups the living crops of each bed apart', () => {
    const index = buildGardenIndex(
      [buildBed()],
      [
        buildGardenCrop({ id: 'one' }),
        buildGardenCrop({ id: 'two' }),
        buildGardenCrop({ id: 'other', bedId: 'other-bed' })
      ],
      PLANTS
    );

    expect([...index.livingCropGroupsByBed.keys()]).toEqual([
      REMINDER_BED_ID,
      'other-bed'
    ]);
    expect(
      index.livingCropGroupsByBed.get(REMINDER_BED_ID)?.[0].crops
    ).toHaveLength(2);
  });
});

describe('groupCropsByPlant', () => {
  it('groups by plant and variety, with unnamed plants last', () => {
    const groups = groupCropsByPlant([
      buildCropOption({
        id: 'unnamed',
        plantId: 'unknown',
        plantName: undefined
      }),
      buildCropOption({ id: 'cherry', variety: 'Cherry' }),
      buildCropOption({ id: 'marzano' }),
      buildCropOption({ id: 'marzano-2' }),
      buildCropOption({
        id: 'lettuce',
        plantId: LETTUCE_PLANT_ID,
        plantName: 'lechuga',
        variety: undefined
      })
    ]);

    expect(groups.map((group) => group.crops.map((crop) => crop.id))).toEqual([
      ['lettuce'],
      ['cherry'],
      ['marzano', 'marzano-2'],
      ['unnamed']
    ]);
  });

  it('orders the crops of a group by sowing day and then by position', () => {
    const [group] = groupCropsByPlant([
      buildCropOption({ id: 'late', sownAt: '2026-11-01' }),
      buildCropOption({ id: 'right', position: { x: 9, y: 1 } }),
      buildCropOption({ id: 'bottom', position: { x: 0, y: 5 } }),
      buildCropOption({ id: 'left', position: { x: 2, y: 1 } })
    ]);

    expect(group.crops.map((crop) => crop.id)).toEqual([
      'left',
      'right',
      'bottom',
      'late'
    ]);
  });
});

describe('cropGroupKey', () => {
  it('tells apart a crop with variety from one without it', () => {
    expect(cropGroupKey({ plantId: 'p', variety: 'Cherry' })).toBe('p|Cherry');
    expect(cropGroupKey({ plantId: 'p' })).toBe('p|');
  });
});
