import { describe, expect, it } from 'vitest';

import {
  buildSavePayload,
  deriveEffectiveStatusChanges
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import type { CropGrowthStatus } from '../../../../../src/types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_A = '5f0c6a3e-1b6e-4f5f-9a51-2a7c1d1e0a01';
const BED_B = '5f0c6a3e-1b6e-4f5f-9a51-2a7c1d1e0a02';

const NO_STATUS_CHANGES: ReadonlyMap<string, CropGrowthStatus> = new Map();

function indexById(
  crops: readonly CropPlacementItem[]
): ReadonlyMap<string, CropPlacementItem> {
  return new Map(crops.map((crop) => [crop.id, crop]));
}

describe('buildSavePayload', () => {
  const serverCrops = [
    buildCropPlacementItem({ id: 'a1', bedId: BED_A, version: 3 }),
    buildCropPlacementItem({ id: 'a2', bedId: BED_A, version: 4 }),
    buildCropPlacementItem({ id: 'b1', bedId: BED_B, version: 7 }),
    buildCropPlacementItem({ id: 'b2', bedId: BED_B, version: 8 })
  ];
  const serverById = indexById(serverCrops);

  it('groups moves and deletions by the bed of each server crop', () => {
    const moved = new Map([
      ['a1', { x: 10, y: 10 }],
      ['b1', { x: 20, y: 20 }]
    ]);
    const deleted = new Set(['a2', 'b2']);

    const payload = buildSavePayload(
      [],
      moved,
      deleted,
      NO_STATUS_CHANGES,
      serverById
    );

    expect(payload.updatesByBed.get(BED_A)).toEqual([
      { id: 'a1', version: 3, position: { x: 10, y: 10 } }
    ]);
    expect(payload.updatesByBed.get(BED_B)).toEqual([
      { id: 'b1', version: 7, position: { x: 20, y: 20 } }
    ]);
    expect(payload.deletionsByBed.get(BED_A)?.map((crop) => crop.id)).toEqual([
      'a2'
    ]);
    expect(payload.deletionsByBed.get(BED_B)?.map((crop) => crop.id)).toEqual([
      'b2'
    ]);
    expect([...payload.affectedBedIds].sort()).toEqual([BED_A, BED_B].sort());
  });

  it('keeps the draft id and growth status of each creation grouped by bed', () => {
    const created = [
      buildCropPlacementItem({
        id: 'draft-1',
        bedId: BED_B,
        plantId: 'plant-1',
        position: { x: 30, y: 30 },
        growthStatus: 'growing',
        isNew: true
      })
    ];

    const payload = buildSavePayload(
      created,
      new Map(),
      new Set(),
      NO_STATUS_CHANGES,
      serverById
    );

    expect(payload.creationsByBed.get(BED_B)).toEqual([
      {
        id: 'draft-1',
        plantId: 'plant-1',
        position: { x: 30, y: 30 },
        growthStatus: 'growing'
      }
    ]);
    expect([...payload.affectedBedIds]).toEqual([BED_B]);
  });

  it('creates a crop as planted when its draft status is unknown', () => {
    const created = [
      buildCropPlacementItem({
        id: 'draft-1',
        bedId: BED_A,
        growthStatus: 'unknown',
        isNew: true
      })
    ];

    const payload = buildSavePayload(
      created,
      new Map(),
      new Set(),
      NO_STATUS_CHANGES,
      serverById
    );

    expect(payload.creationsByBed.get(BED_A)?.[0].growthStatus).toBe('planted');
  });

  it('merges the move and the status change of a crop in a single item', () => {
    const payload = buildSavePayload(
      [],
      new Map([['a1', { x: 20, y: 15 }]]),
      new Set(),
      new Map<string, CropGrowthStatus>([
        ['a1', 'growing'],
        ['b1', 'harvested']
      ]),
      serverById
    );

    expect(payload.updatesByBed.get(BED_A)).toStrictEqual([
      {
        id: 'a1',
        version: 3,
        position: { x: 20, y: 15 },
        growthStatus: 'growing'
      }
    ]);
    expect(payload.updatesByBed.get(BED_B)).toStrictEqual([
      { id: 'b1', version: 7, growthStatus: 'harvested' }
    ]);
    expect([...payload.affectedBedIds].sort()).toEqual([BED_A, BED_B].sort());
  });

  it('ignores moves, status changes and deletions of crops that are not on the server', () => {
    const payload = buildSavePayload(
      [],
      new Map([['ghost', { x: 1, y: 1 }]]),
      new Set(['phantom']),
      new Map<string, CropGrowthStatus>([['spectre', 'dead']]),
      serverById
    );

    expect(payload.updatesByBed.size).toBe(0);
    expect(payload.deletionsByBed.size).toBe(0);
    expect(payload.affectedBedIds.size).toBe(0);
  });
});

describe('deriveEffectiveStatusChanges', () => {
  const serverById = indexById([
    buildCropPlacementItem({ id: 'planted-1', growthStatus: 'planted' }),
    buildCropPlacementItem({ id: 'planted-2', growthStatus: 'planted' }),
    buildCropPlacementItem({ id: 'growing-1', growthStatus: 'growing' }),
    buildCropPlacementItem({ id: 'dead-1', growthStatus: 'dead' }),
    buildCropPlacementItem({ id: 'harvested-1', growthStatus: 'harvested' })
  ]);

  it('keeps the changes whose origin still matches the server', () => {
    const effective = deriveEffectiveStatusChanges(
      new Map([
        ['planted-1', { from: 'planted', to: 'harvested' }],
        ['dead-1', { from: 'dead', to: 'growing' }]
      ]),
      new Set(),
      serverById
    );

    expect([...effective]).toEqual([
      ['planted-1', 'harvested'],
      ['dead-1', 'growing']
    ]);
  });

  it.each<[string, string, { from: CropGrowthStatus; to: CropGrowthStatus }]>([
    ['is not on the server', 'ghost', { from: 'planted', to: 'dead' }],
    ['is deleted in the draft', 'planted-2', { from: 'planted', to: 'dead' }],
    ['became dead elsewhere', 'dead-1', { from: 'planted', to: 'harvested' }],
    [
      'changed between living statuses elsewhere',
      'growing-1',
      { from: 'planted', to: 'seeded' }
    ],
    [
      'is already persisted',
      'harvested-1',
      { from: 'planted', to: 'harvested' }
    ]
  ])('drops the change of a crop that %s', (_label, id, change) => {
    const effective = deriveEffectiveStatusChanges(
      new Map([[id, change]]),
      new Set(['planted-2']),
      serverById
    );

    expect(effective.size).toBe(0);
  });
});
