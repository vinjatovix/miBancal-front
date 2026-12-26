import { describe, expect, it } from 'vitest';

import { buildSavePayload } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import type { CorrectedValues } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import type { NewCrop } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropCorrection } from '../../../../fixtures/plantInstances/buildCropCorrection';
import {
  buildCropPlacementItem,
  buildNewCrop
} from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = 'bed-1';
const SAVED_CROP = buildCropPlacementItem({ id: 'crop-1', bedId: BED_ID });

function createdItem(crop: Partial<NewCrop>) {
  const payload = buildSavePayload(
    [buildNewCrop({ bedId: BED_ID, ...crop })],
    new Map(),
    new Map(),
    new Map(),
    new Map(),
    new Map()
  );
  return payload.creationsByBed.get(BED_ID)?.[0];
}

function correctedItem(changes: CorrectedValues) {
  const payload = buildSavePayload(
    [],
    new Map(),
    new Map(),
    new Map(),
    new Map([['crop-1', buildCropCorrection({ changes })]]),
    new Map([['crop-1', SAVED_CROP]])
  );
  return payload.updatesByBed.get(BED_ID)?.[0];
}

describe('buildSavePayload with the seed lot, the variety and the notes', () => {
  it('creates a crop with its texts', () => {
    expect(
      createdItem({ variety: 'Raf', notes: 'Junto al muro' })
    ).toMatchObject({ variety: 'Raf', notes: 'Junto al muro' });
  });

  it.each([{}, { variety: undefined, notes: undefined }])(
    'creates a crop without texts from %o',
    (texts) => {
      const item = createdItem(texts);

      expect(item).not.toHaveProperty('variety');
      expect(item).not.toHaveProperty('notes');
    }
  );

  it.each<[string, CorrectedValues]>([
    ['the variety', { variety: 'Raf' }],
    ['an erased variety', { variety: null }],
    ['erased notes and a lot', { notes: null, seedLotId: 'lot-2' }],
    ['no lot', { seedLotId: null }]
  ])('updates only %s', (_, changes) => {
    expect(correctedItem(changes)).toEqual({
      id: 'crop-1',
      version: 1,
      ...changes
    });
  });
});
