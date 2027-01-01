import { describe, expect, it } from 'vitest';

import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import {
  buildHandoverEntry,
  buildPrickingOutEntry,
  buildSeedlingPlantingEntry,
  buildSowingEntry,
  buildThinningEntry,
  buildTransplantEntry,
  buildTransplantSetEntry,
  buildWateringEntry,
  LOG_CROP_ID,
  LOG_RETIRED_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogIndex } from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildLogNames } from '../../../fixtures/cultivationLog/buildLogNames';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';

const CURRENT_USER = 'hortelano';

function makeNames(overrides: Partial<LogNames> = {}): LogNames {
  return {
    bedsById: new Map(),
    cropsById: new Map(),
    plantsById: new Map(),
    bedsStatus: LOG_GARDEN_STATUSES.success,
    areSharedBedsLoading: false,
    areCropsLoading: false,
    arePlantsLoading: false,
    gardenInputs: {
      items: [],
      bySlug: new Map(),
      isLoading: false,
      error: null,
      retry: () => {}
    },
    anomalies: {
      items: [],
      bySlug: new Map(),
      isLoading: false,
      error: null,
      retry: () => {}
    },
    ...overrides
  };
}

describe('toLogEntryView (deletion permission rules)', () => {
  it('allows delete on an owned entry', () => {
    const entry = buildWateringEntry({ permission: 'owner' });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.canDelete).toBe(true);
  });

  it('allows delete on an entry of an editor in my own garden', () => {
    const entry = buildWateringEntry({
      permission: 'owner',
      recordedBy: 'lucia'
    });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.canDelete).toBe(true);
  });

  it('allows delete on a shared entry that I created', () => {
    const entry = buildWateringEntry({
      permission: 'editor',
      recordedBy: CURRENT_USER
    });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.canDelete).toBe(true);
  });

  it('forbids delete on a shared entry created by someone else', () => {
    const entry = buildWateringEntry({
      permission: 'editor',
      recordedBy: 'lucia'
    });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.canDelete).toBe(false);
  });

  it('forbids delete on a shared entry without author', () => {
    const entry = buildWateringEntry({
      permission: 'editor',
      recordedBy: undefined
    });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.canDelete).toBe(false);
  });

  it('forbids delete on a shared outgoing transplant even if created by me', () => {
    const entry = buildTransplantEntry({
      permission: 'editor',
      recordedBy: CURRENT_USER,
      details: { fromBedId: 'bed-1', toBedId: undefined }
    });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.canDelete).toBe(false);
  });

  it.each([
    ['a sowing', buildSowingEntry],
    ['a thinning', buildThinningEntry],
    ['a pricking out', buildPrickingOutEntry]
  ])('allows the owner to delete %s of an editor', (_label, build) => {
    const entry = build({ permission: 'owner', recordedBy: 'lucia' });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.canDelete).toBe(true);
  });

  it.each([
    ['allows', CURRENT_USER, true],
    ['forbids', 'lucia', false]
  ])(
    '%s an editor to delete a sowing recorded by %s',
    (_verb, recordedBy, expected) => {
      const entry = buildSowingEntry({ permission: 'editor', recordedBy });

      const view = toLogEntryView(entry, makeNames(), {
        currentUsername: CURRENT_USER
      });

      expect(view.canDelete).toBe(expected);
    }
  );

  it.each([
    ['allows', 'a pricking out with', buildPrickingOutEntry, 'bed-2', true],
    [
      'forbids',
      'a pricking out without',
      buildPrickingOutEntry,
      undefined,
      false
    ],
    [
      'allows',
      'a transplant of several plants with',
      buildTransplantSetEntry,
      'bed-2',
      true
    ],
    [
      'forbids',
      'a transplant of several plants without',
      buildTransplantSetEntry,
      undefined,
      false
    ]
  ])(
    '%s its author to delete %s a visible destination in a shared garden',
    (_verb, _work, build, toBedId, expected) => {
      const entry = build({
        permission: 'editor',
        recordedBy: CURRENT_USER,
        details: { fromBedId: 'bed-1', toBedId }
      });

      const view = toLogEntryView(entry, makeNames(), {
        currentUsername: CURRENT_USER
      });

      expect(view.canDelete).toBe(expected);
    }
  );

  it.each([
    ['allows', 'owner', 'lucia', true],
    ['allows', 'owner', CURRENT_USER, true],
    ['forbids', 'editor', CURRENT_USER, false],
    ['forbids', undefined, CURRENT_USER, false]
  ] as const)(
    '%s delete on a handover with permission %s recorded by %s',
    (_verb, permission, recordedBy, expected) => {
      const entry = buildHandoverEntry({ permission, recordedBy });

      const view = toLogEntryView(entry, makeNames(), {
        currentUsername: CURRENT_USER
      });

      expect(view.canDelete).toBe(expected);
    }
  );
});

describe('toLogEntryView (plants still in the garden)', () => {
  const FIRST_RETIRED = buildCropHistoryEntry({ plantInstanceId: LOG_CROP_ID });
  const SECOND_RETIRED = buildCropHistoryEntry({
    plantInstanceId: LOG_RETIRED_CROP_ID
  });
  const SECOND_MOVED_AWAY = buildCropHistoryEntry({
    plantInstanceId: LOG_RETIRED_CROP_ID,
    removedAt: undefined,
    endReason: 'transplanted',
    growthStatus: 'growing'
  });
  const BOTH_RETIRED = buildLogIndex({
    beds: [],
    kept: [FIRST_RETIRED, SECOND_RETIRED]
  }).cropsById;

  function areCropsRetired(overrides: Partial<LogNames>) {
    return toLogEntryView(
      buildSeedlingPlantingEntry(),
      buildLogNames(overrides)
    ).areCropsRetired;
  }

  it('knows that every plant was removed', () => {
    expect(areCropsRetired({ cropsById: BOTH_RETIRED })).toBe(true);
  });

  it.each([
    [
      'one plant is active',
      { cropsById: buildLogIndex({ kept: [SECOND_RETIRED] }).cropsById }
    ],
    [
      'one plant is unknown',
      {
        cropsById: buildLogIndex({ beds: [], kept: [FIRST_RETIRED] }).cropsById
      }
    ],
    [
      'one plant moved to a bed out of sight',
      {
        cropsById: buildLogIndex({
          beds: [],
          kept: [FIRST_RETIRED, SECOND_MOVED_AWAY]
        }).cropsById
      }
    ],
    [
      'the beds are loading',
      { cropsById: BOTH_RETIRED, bedsStatus: LOG_GARDEN_STATUSES.loading }
    ],
    [
      'the beds failed',
      { cropsById: BOTH_RETIRED, bedsStatus: LOG_GARDEN_STATUSES.error }
    ],
    [
      'the shared beds are loading',
      { cropsById: BOTH_RETIRED, areSharedBedsLoading: true }
    ],
    [
      'the history is loading',
      { cropsById: BOTH_RETIRED, areCropsLoading: true }
    ]
  ])('does not take the plants as removed when %s', (_label, overrides) => {
    expect(areCropsRetired(overrides)).toBe(false);
  });
});
