import { describe, expect, it } from 'vitest';

import { buildSavePayload } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_A = '5f0c6a3e-1b6e-4f5f-9a51-2a7c1d1e0a01';

describe('buildSavePayload with an unplaced crop', () => {
  it('sends the placement of an unplaced crop as a batch update', () => {
    const unplaced = omitKeys(
      buildCropPlacementItem({ id: 'u1', bedId: BED_A, version: 5 }),
      ['position']
    );

    const payload = buildSavePayload(
      [],
      new Map([['u1', { x: 12, y: 34 }]]),
      new Map(),
      new Map(),
      new Map(),
      new Map([['u1', unplaced]])
    );

    expect(payload.updatesByBed.get(BED_A)).toEqual([
      { id: 'u1', version: 5, position: { x: 12, y: 34 } }
    ]);
  });
});
