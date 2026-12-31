import { describe, expect, it } from 'vitest';

import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import {
  buildHandoverEntry,
  buildPrickingOutEntry,
  buildSowingEntry,
  buildThinningEntry,
  buildTransplantEntry,
  buildTransplantSetEntry,
  buildWateringEntry
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';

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
