import { describe, expect, it } from 'vitest';

import {
  bedState,
  isDeletedBed,
  type LogNames
} from '../../../../src/pages/cultivationLog/utils/logNames';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';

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
    const state = bedState(
      'any-bed',
      { bedName: 'Bancal en carga', permission: 'editor' },
      names
    );

    expect(state.status).toBe('loading');
  });

  it('reports unavailable when beds failed and recorded name is missing', () => {
    const names = makeNames({ bedsStatus: LOG_GARDEN_STATUSES.error });
    const state = bedState('any-bed', { permission: 'editor' }, names);

    expect(state.status).toBe('unavailable');
  });
});
