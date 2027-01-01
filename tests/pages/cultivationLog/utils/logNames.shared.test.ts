import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import {
  bedState,
  isDeletedBed,
  type LogNames
} from '../../../../src/pages/cultivationLog/utils/logNames';
import { bedNameText } from '../../../../src/pages/cultivationLog/utils/logNameTexts';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';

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

describe('logNames (shared bed state)', () => {
  it('marks an absent owned bed as deleted when bedsStatus is success', () => {
    const names = makeNames({ bedsStatus: LOG_GARDEN_STATUSES.success });
    const state = bedState('absent-own', { bedName: 'Bancal Antiguo' }, names);

    expect(state.status).toBe('found');
    if (state.status === 'found') {
      expect(state.value.isDeleted).toBe(true);
    }
    expect(isDeletedBed(state)).toBe(true);
  });

  it('does NOT mark an absent shared bed as deleted even when bedsStatus is success', () => {
    const names = makeNames({ bedsStatus: LOG_GARDEN_STATUSES.success });
    const state = bedState(
      'absent-shared',
      { bedName: 'Bancal Compartido', permission: 'editor' },
      names
    );

    expect(state.status).toBe('found');
    if (state.status === 'found') {
      expect(state.value.isDeleted).toBe(false);
    }
    expect(isDeletedBed(state)).toBe(false);
  });

  it('reports loading while beds are loading', () => {
    const names = makeNames({ bedsStatus: LOG_GARDEN_STATUSES.loading });
    const state = bedState('any-bed', { bedName: 'Bancal en carga' }, names);

    expect(state.status).toBe('loading');
  });

  it('waits for the shared beds only in a shared entry', () => {
    const names = makeNames({ areSharedBedsLoading: true });

    expect(
      bedState('b', { bedName: 'Ajeno', permission: 'editor' }, names).status
    ).toBe('loading');
    expect(bedState('b', { bedName: 'Propio' }, names).status).toBe('found');
  });

  it('names a shared bed with its current location before the recorded one', () => {
    const names = makeNames({
      bedsById: new Map([
        ['b', { id: 'b', name: 'Bancal nuevo', locationName: 'Huerto nuevo' }]
      ])
    });

    const state = bedState(
      'b',
      {
        bedName: 'Bancal viejo',
        locationName: 'Huerto viejo',
        permission: 'editor'
      },
      names
    );

    expect(bedNameText(state)).toBe(
      'Bancal viejo (ahora «Bancal nuevo») · Huerto nuevo'
    );
  });

  it('reports unavailable when beds failed and recorded name is missing', () => {
    const names = makeNames({ bedsStatus: LOG_GARDEN_STATUSES.error });
    const state = bedState('any-bed', { permission: 'editor' }, names);

    expect(state.status).toBe('unavailable');
  });
});
