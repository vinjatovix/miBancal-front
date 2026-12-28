import { describe, expect, it } from 'vitest';

import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildWateringEntry } from '../../../fixtures/cultivationLog/buildCultivationLogEntry';

function makeNames(overrides: Partial<LogNames> = {}): LogNames {
  return {
    bedsById: new Map(),
    cropsById: new Map(),
    plantsById: new Map(),
    bedsStatus: LOG_GARDEN_STATUSES.success,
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

describe('toLogEntryView (shared entries)', () => {
  it('adds sharing badge and location name for an editor entry', () => {
    const entry = buildWateringEntry({
      permission: 'editor',
      locationId: 'loc-1',
      locationName: 'Huerto de Lucía'
    });
    const names = makeNames();

    const view = toLogEntryView(entry, names, {
      locationsById: new Map([
        [
          'loc-1',
          buildLocation({
            id: 'loc-1',
            name: 'Huerto de Lucía',
            ownerUsername: 'Lucía'
          })
        ]
      ]),
      currentUserId: 'user-me'
    });

    expect(view.sharingBadge).toBe('Compartido por Lucía');
    expect(view.locationName).toBe('Huerto de Lucía');
  });

  it('treats an entry without permission as own and without sharing badge', () => {
    const entry = buildWateringEntry({ permission: undefined });
    const names = makeNames();

    const view = toLogEntryView(entry, names);

    expect(view.sharingBadge).toBeUndefined();
    expect(view.canDelete).toBe(true);
  });

  it('allows delete on shared entry only when recordedBy matches currentUserId', () => {
    const names = makeNames();
    const mySharedEntry = buildWateringEntry({
      permission: 'editor',
      recordedBy: 'user-me'
    });
    const otherSharedEntry = buildWateringEntry({
      permission: 'editor',
      recordedBy: 'user-other'
    });

    const myView = toLogEntryView(mySharedEntry, names, {
      currentUserId: 'user-me'
    });
    const otherView = toLogEntryView(otherSharedEntry, names, {
      currentUserId: 'user-me'
    });

    expect(myView.canDelete).toBe(true);
    expect(otherView.canDelete).toBe(false);
  });
});
