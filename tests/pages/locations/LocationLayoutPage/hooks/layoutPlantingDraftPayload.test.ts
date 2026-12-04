import { describe, expect, it } from 'vitest';

import { buildSavePayload } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_A = '5f0c6a3e-1b6e-4f5f-9a51-2a7c1d1e0a01';
const BED_B = '5f0c6a3e-1b6e-4f5f-9a51-2a7c1d1e0a02';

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

    const payload = buildSavePayload([], moved, deleted, serverById);

    expect(payload.movesByBed.get(BED_A)).toEqual([
      { id: 'a1', version: 3, position: { x: 10, y: 10 } }
    ]);
    expect(payload.movesByBed.get(BED_B)).toEqual([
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

  it('keeps the draft id of each creation grouped by bed', () => {
    const created = [
      buildCropPlacementItem({
        id: 'draft-1',
        bedId: BED_B,
        plantId: 'plant-1',
        position: { x: 30, y: 30 },
        isNew: true
      })
    ];

    const payload = buildSavePayload(created, new Map(), new Set(), serverById);

    expect(payload.creationsByBed.get(BED_B)).toEqual([
      { id: 'draft-1', plantId: 'plant-1', position: { x: 30, y: 30 } }
    ]);
    expect([...payload.affectedBedIds]).toEqual([BED_B]);
  });

  it('ignores moves and deletions of crops that are not on the server', () => {
    const payload = buildSavePayload(
      [],
      new Map([['ghost', { x: 1, y: 1 }]]),
      new Set(['phantom']),
      serverById
    );

    expect(payload.movesByBed.size).toBe(0);
    expect(payload.deletionsByBed.size).toBe(0);
    expect(payload.affectedBedIds.size).toBe(0);
  });
});
