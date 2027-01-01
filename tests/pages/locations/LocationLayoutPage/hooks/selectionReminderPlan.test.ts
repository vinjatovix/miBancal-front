import { describe, expect, it } from 'vitest';

import { planSelectionReminder } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/selectionReminderPlan';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';
const OTHER_BED_ID = 'e3b07384-d113-48e0-bb12-f0183f05b0c9';

const BEDS = new Map([
  [BED_ID, { name: 'B1' }],
  [OTHER_BED_ID, { name: 'B2' }]
]);

const carrotRight = buildCropPlacementItem({
  id: 'carrot-right',
  commonName: 'zanahoria',
  position: { x: 90, y: 40 }
});
const carrotLeft = buildCropPlacementItem({
  id: 'carrot-left',
  commonName: 'zanahoria',
  position: { x: 30, y: 40 }
});
const onionAbove = buildCropPlacementItem({
  id: 'onion-above',
  commonName: 'cebolla',
  growthStatus: 'growing',
  position: { x: 200, y: 10 }
});
const unsaved = buildCropPlacementItem({ id: 'new', isNew: true });
const harvested = buildCropPlacementItem({
  id: 'harvested',
  growthStatus: 'harvested'
});

describe('planSelectionReminder', () => {
  it('blocks an empty selection', () => {
    expect(planSelectionReminder([], BEDS)).toEqual({
      ok: false,
      reason: 'empty'
    });
  });

  it('asks to save first when only unsaved plants are left', () => {
    expect(planSelectionReminder([unsaved, harvested], BEDS)).toEqual({
      ok: false,
      reason: 'unsaved'
    });
  });

  it('blocks plants that no longer grow', () => {
    expect(planSelectionReminder([harvested], BEDS)).toEqual({
      ok: false,
      reason: 'notLiving'
    });
  });

  it('keeps saved living plants top to bottom, left to right, and counts the rest', () => {
    expect(
      planSelectionReminder(
        [carrotRight, unsaved, carrotLeft, harvested, onionAbove],
        BEDS
      )
    ).toEqual({
      ok: true,
      selection: {
        bedId: BED_ID,
        bedName: 'B1',
        plantInstanceIds: ['onion-above', 'carrot-left', 'carrot-right'],
        plantNames: ['cebolla', 'zanahoria', 'zanahoria'],
        skippedCount: 2
      }
    });
  });

  it('names the bed of the selected plants', () => {
    expect(
      planSelectionReminder(
        [buildCropPlacementItem({ id: 'leek', bedId: OTHER_BED_ID })],
        BEDS
      )
    ).toMatchObject({
      ok: true,
      selection: { bedId: OTHER_BED_ID, bedName: 'B2' }
    });
  });
});
