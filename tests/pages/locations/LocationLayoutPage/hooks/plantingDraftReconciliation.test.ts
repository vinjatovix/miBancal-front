import { describe, expect, it } from 'vitest';

import { creationItemOf } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftPayload';
import { MISTAKE_REMOVAL } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import {
  reconcilePlantingDraft,
  type PlantingChanges,
  type SentCreations,
  type ServerCropState
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/plantingDraftReconciliation';
import type { NewCrop } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildNewCrop } from '../../../../fixtures/plantInstances/buildPlantInstance';

const CROP = 'crop-1';
const OTHER = 'crop-2';
const SENT_PLACE = { x: 10, y: 10 };
const LATER_PLACE = { x: 70, y: 70 };
const ELSEWHERE = { x: 200, y: 200 };

const sentCrop = buildNewCrop({
  id: CROP,
  commonName: 'Tomate',
  position: SENT_PLACE,
  growthStatus: 'planted'
});
const SENT: SentCreations = new Map([[CROP, creationItemOf(sentCrop)]]);
const NOTHING_SENT: SentCreations = new Map();

function changesWith(overrides: Partial<PlantingChanges>): PlantingChanges {
  return {
    created: [],
    moved: new Map(),
    removals: new Map(),
    statusChanges: new Map(),
    ...overrides
  };
}

function serverWith(
  crop: Partial<ServerCropState> = {}
): ReadonlyMap<string, ServerCropState> {
  return new Map([
    [CROP, { position: SENT_PLACE, growthStatus: 'planted', ...crop }]
  ]);
}

function reconcileCreated(
  crop: Partial<NewCrop>,
  server: Partial<ServerCropState> = {},
  sent: SentCreations = SENT
) {
  return reconcilePlantingDraft(
    changesWith({ created: [{ ...sentCrop, ...crop }] }),
    serverWith(server),
    sent
  );
}

describe('reconcilePlantingDraft', () => {
  it('forgets the sowing that the plan already has', () => {
    const other = buildNewCrop({ id: OTHER });

    const { kept, lost } = reconcilePlantingDraft(
      changesWith({ created: [sentCrop, other] }),
      serverWith(),
      SENT
    );

    expect(kept).toEqual(changesWith({ created: [other] }));
    expect(lost).toEqual([]);
  });

  it('turns what changed after sending into a move and a status change', () => {
    const { kept } = reconcileCreated({
      position: LATER_PLACE,
      growthStatus: 'growing'
    });

    expect(kept).toEqual(
      changesWith({
        moved: new Map([[CROP, LATER_PLACE]]),
        statusChanges: new Map([[CROP, { from: 'planted', to: 'growing' }]])
      })
    );
  });

  it('keeps the place and the status given later by someone else', () => {
    const { kept } = reconcileCreated(
      {},
      { position: ELSEWHERE, growthStatus: 'growing' }
    );

    expect(kept).toEqual(changesWith({}));
  });

  it('compares with the plan when it does not know what was sent', () => {
    const { kept } = reconcileCreated(
      {},
      { position: ELSEWHERE },
      NOTHING_SENT
    );

    expect(kept).toEqual(changesWith({ moved: new Map([[CROP, SENT_PLACE]]) }));
  });

  it('tells the data changed after sending that cannot be kept', () => {
    const { kept, lost } = reconcileCreated({
      variety: 'Marmande',
      notes: 'Junto al pozo'
    });

    expect(kept).toEqual(changesWith({}));
    expect(lost).toEqual([
      { cropName: 'Tomate', fields: ['variety', 'notes'] }
    ]);
  });

  it('tells the nursery changed after sending a new seedling', () => {
    const plantedAt = '2026-12-04';
    const sent = creationItemOf({
      ...sentCrop,
      boughtSeedling: { plantedAt, nursery: 'Vivero Sol' }
    });

    const { lost } = reconcileCreated(
      { boughtSeedling: { plantedAt, nursery: 'Vivero Luna' } },
      {},
      new Map([[CROP, sent]])
    );

    expect(lost).toEqual([{ cropName: 'Tomate', fields: ['boughtSeedling'] }]);
  });

  it('forgets the changes of a crop that no longer exists', () => {
    const { kept } = reconcilePlantingDraft(
      changesWith({
        moved: new Map([[OTHER, LATER_PLACE]]),
        removals: new Map([[OTHER, MISTAKE_REMOVAL]]),
        statusChanges: new Map([[OTHER, { from: 'planted', to: 'growing' }]])
      }),
      serverWith(),
      NOTHING_SENT
    );

    expect(kept).toEqual(changesWith({}));
  });

  it('forgets a move and a status that the plan already has', () => {
    const { kept } = reconcilePlantingDraft(
      changesWith({
        moved: new Map([[CROP, SENT_PLACE]]),
        statusChanges: new Map([[CROP, { from: 'growing', to: 'planted' }]])
      }),
      serverWith(),
      NOTHING_SENT
    );

    expect(kept).toEqual(changesWith({}));
  });

  it('gives back the same changes when nothing is obsolete', () => {
    const changes = changesWith({
      created: [buildNewCrop({ id: OTHER })],
      moved: new Map([[CROP, LATER_PLACE]]),
      removals: new Map([[CROP, MISTAKE_REMOVAL]]),
      statusChanges: new Map([[CROP, { from: 'planted', to: 'growing' }]])
    });

    expect(
      reconcilePlantingDraft(changes, serverWith(), NOTHING_SENT).kept
    ).toBe(changes);
  });
});
