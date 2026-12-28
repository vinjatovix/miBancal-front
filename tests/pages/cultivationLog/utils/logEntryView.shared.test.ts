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

describe('toLogEntryView (shared entries)', () => {
  it('adds the sharing badge to an editor entry', () => {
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
      currentUsername: 'hortelano'
    });

    expect(view.sharingBadge).toBe('Compartido por Lucía');
  });

  it('treats an entry without permission as own and without sharing badge', () => {
    const entry = buildWateringEntry({ permission: undefined });
    const names = makeNames();

    const view = toLogEntryView(entry, names);

    expect(view.sharingBadge).toBeUndefined();
    expect(view.canDelete).toBe(true);
  });

  it('allows delete on shared entry only when the session user recorded it', () => {
    const names = makeNames();
    const mySharedEntry = buildWateringEntry({
      permission: 'editor',
      recordedBy: 'hortelano'
    });
    const otherSharedEntry = buildWateringEntry({
      permission: 'editor',
      recordedBy: 'lucia'
    });

    const myView = toLogEntryView(mySharedEntry, names, {
      currentUsername: 'hortelano'
    });
    const otherView = toLogEntryView(otherSharedEntry, names, {
      currentUsername: 'hortelano'
    });

    expect(myView.canDelete).toBe(true);
    expect(otherView.canDelete).toBe(false);
  });
});
