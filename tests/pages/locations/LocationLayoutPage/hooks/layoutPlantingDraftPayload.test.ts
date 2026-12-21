import { describe, expect, it } from 'vitest';

import {
  buildSavePayload,
  deriveEffectiveStatusChanges
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import type { CropGrowthStatus } from '../../../../../src/types/PlantInstance/PlantInstance';
import { MISTAKE_REMOVAL } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import type {
  CropPlacementItem,
  CropRemoval,
  CropRemovals
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_A = '5f0c6a3e-1b6e-4f5f-9a51-2a7c1d1e0a01';
const BED_B = '5f0c6a3e-1b6e-4f5f-9a51-2a7c1d1e0a02';

const NO_STATUS_CHANGES: ReadonlyMap<string, CropGrowthStatus> = new Map();
const NO_REMOVALS: CropRemovals = new Map();
const HARVESTED: CropRemoval = { reason: 'harvested', endedAt: '2026-12-06' };

function mistakes(ids: readonly string[]): CropRemovals {
  return new Map(ids.map((id) => [id, MISTAKE_REMOVAL]));
}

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

  it('groups moves and removals by the bed of each server crop', () => {
    const moved = new Map([
      ['a1', { x: 10, y: 10 }],
      ['b1', { x: 20, y: 20 }]
    ]);

    const payload = buildSavePayload(
      [],
      moved,
      mistakes(['a2', 'b2']),
      NO_STATUS_CHANGES,
      serverById
    );

    expect(payload.updatesByBed.get(BED_A)).toEqual([
      { id: 'a1', version: 3, position: { x: 10, y: 10 } }
    ]);
    expect(payload.updatesByBed.get(BED_B)).toEqual([
      { id: 'b1', version: 7, position: { x: 20, y: 20 } }
    ]);
    expect(payload.removalsByBed.get(BED_A)?.map((item) => item.id)).toEqual([
      'a2'
    ]);
    expect(payload.removalsByBed.get(BED_B)?.map((item) => item.id)).toEqual([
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
      NO_REMOVALS,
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

  it('keeps the seeded status of a creation in a seedbed', () => {
    const created = [
      buildCropPlacementItem({
        id: 'draft-1',
        bedId: BED_A,
        growthStatus: 'seeded',
        isNew: true
      })
    ];

    const payload = buildSavePayload(
      created,
      new Map(),
      NO_REMOVALS,
      NO_STATUS_CHANGES,
      serverById
    );

    expect(payload.creationsByBed.get(BED_A)?.[0].growthStatus).toBe('seeded');
  });

  it('preserves holeId and seedLotId on creations that carry them', () => {
    const created = [
      buildCropPlacementItem({
        id: 'draft-hole-1',
        bedId: BED_A,
        plantId: 'plant-1',
        position: { x: 10, y: 10 },
        growthStatus: 'seeded',
        holeId: 'hole-123',
        seedLotId: 'lot-456',
        isNew: true
      })
    ];

    const payload = buildSavePayload(
      created,
      new Map(),
      NO_REMOVALS,
      NO_STATUS_CHANGES,
      serverById
    );

    expect(payload.creationsByBed.get(BED_A)).toEqual([
      {
        id: 'draft-hole-1',
        plantId: 'plant-1',
        position: { x: 10, y: 10 },
        growthStatus: 'seeded',
        holeId: 'hole-123',
        seedLotId: 'lot-456'
      }
    ]);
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
      NO_REMOVALS,
      NO_STATUS_CHANGES,
      serverById
    );

    expect(payload.creationsByBed.get(BED_A)?.[0].growthStatus).toBe('planted');
  });

  it('merges the move and the status change of a crop in a single item', () => {
    const payload = buildSavePayload(
      [],
      new Map([['a1', { x: 20, y: 15 }]]),
      NO_REMOVALS,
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
      mistakes(['phantom']),
      new Map<string, CropGrowthStatus>([['spectre', 'dead']]),
      serverById
    );

    expect(payload.updatesByBed.size).toBe(0);
    expect(payload.removalsByBed.size).toBe(0);
    expect(payload.affectedBedIds.size).toBe(0);
  });

  it('groups a retirement and a mistake of the same bed with their reasons', () => {
    const removals: CropRemovals = new Map([
      ['a1', HARVESTED],
      ['a2', MISTAKE_REMOVAL]
    ]);

    const payload = buildSavePayload(
      [],
      new Map(),
      removals,
      NO_STATUS_CHANGES,
      serverById
    );

    expect(payload.removalsByBed.get(BED_A)).toEqual([
      { id: 'a1', crop: serverById.get('a1'), removal: HARVESTED },
      { id: 'a2', crop: serverById.get('a2'), removal: MISTAKE_REMOVAL }
    ]);
    expect([...payload.affectedBedIds]).toEqual([BED_A]);
  });

  it('leaves retired crops out of the updates even with a pending move or status', () => {
    const payload = buildSavePayload(
      [],
      new Map([['a1', { x: 5, y: 5 }]]),
      new Map([['a1', HARVESTED]]),
      new Map<string, CropGrowthStatus>([['a1', 'dead']]),
      serverById
    );

    expect(payload.updatesByBed.size).toBe(0);
    expect(payload.removalsByBed.get(BED_A)?.map((item) => item.id)).toEqual([
      'a1'
    ]);
  });
});

describe('buildSavePayload with an unplaced crop', () => {
  it('sends the placement of an unplaced crop as a batch update', () => {
    const unplaced = omitKeys(
      buildCropPlacementItem({ id: 'u1', bedId: BED_A, version: 5 }),
      ['position']
    );

    const payload = buildSavePayload(
      [],
      new Map([['u1', { x: 12, y: 34 }]]),
      NO_REMOVALS,
      NO_STATUS_CHANGES,
      new Map([['u1', unplaced]])
    );

    expect(payload.updatesByBed.get(BED_A)).toEqual([
      { id: 'u1', version: 5, position: { x: 12, y: 34 } }
    ]);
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
      NO_REMOVALS,
      serverById
    );

    expect([...effective]).toEqual([
      ['planted-1', 'harvested'],
      ['dead-1', 'growing']
    ]);
  });

  it.each<[string, string, { from: CropGrowthStatus; to: CropGrowthStatus }]>([
    ['is not on the server', 'ghost', { from: 'planted', to: 'dead' }],
    ['is removed in the draft', 'planted-2', { from: 'planted', to: 'dead' }],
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
      new Map([['planted-2', HARVESTED]]),
      serverById
    );

    expect(effective.size).toBe(0);
  });
});
