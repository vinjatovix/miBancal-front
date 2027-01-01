import { describe, expect, it } from 'vitest';

import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import { DELETED_ACCOUNT_HOLDER } from '../../../../src/shared/utils/gardenSharing';
import { buildWateringEntry } from '../../../fixtures/cultivationLog/buildCultivationLogEntry';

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

describe('toLogEntryView (author)', () => {
  it('shows author when recorded by another person', () => {
    const entry = buildWateringEntry({ recordedBy: 'lucia' });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.recordedBy).toBe('lucia');
  });

  it('omits author when recorded by the session user', () => {
    const entry = buildWateringEntry({ recordedBy: CURRENT_USER });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.recordedBy).toBeUndefined();
  });

  it('omits author when recordedBy is absent', () => {
    const entry = buildWateringEntry({ recordedBy: undefined });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.recordedBy).toBeUndefined();
  });

  it('translates deleted-account-holder to una cuenta borrada', () => {
    const entry = buildWateringEntry({ recordedBy: DELETED_ACCOUNT_HOLDER });

    const view = toLogEntryView(entry, makeNames(), {
      currentUsername: CURRENT_USER
    });

    expect(view.recordedBy).toBe('una cuenta borrada');
  });
});
