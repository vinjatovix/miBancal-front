import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useLogCatalogs,
  type LogCatalogNeeds
} from '../../../../src/pages/cultivationLog/hooks/useLogCatalogs';
import { getAnomalyCatalogSummaries } from '../../../../src/services/anomalies.service';
import { getGardenInputCatalog } from '../../../../src/services/gardenInputs.service';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../../fixtures/anomalies/buildAnomalySummary';
import { NETTLE } from '../../../fixtures/cultivationLog/buildLogNames';
import {
  createLogHookHarness,
  signInLogUser
} from '../cultivationLogHookHarness';

vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn()
}));
vi.mock('../../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));

const mocks = {
  getAnomalyCatalogSummaries: vi.mocked(getAnomalyCatalogSummaries),
  getGardenInputCatalog: vi.mocked(getGardenInputCatalog)
};

const BOTH: LogCatalogNeeds = { gardenInputs: true, anomalies: true };

function renderCatalogs(needs: LogCatalogNeeds) {
  const { wrapper } = createLogHookHarness();
  return renderHook(() => useLogCatalogs(needs), { wrapper });
}

beforeEach(() => {
  vi.clearAllMocks();
  signInLogUser();
  mocks.getGardenInputCatalog.mockResolvedValue([
    NETTLE,
    { slug: 'old', name: 'Viejo', status: 'deleted' }
  ]);
  mocks.getAnomalyCatalogSummaries.mockResolvedValue([
    buildAnomalySummary(),
    buildRetiredAnomalySummary({ slug: 'old' })
  ]);
});

describe('useLogCatalogs', () => {
  it('asks for nothing when nothing needs the catalogs', () => {
    const { result } = renderCatalogs({
      gardenInputs: false,
      anomalies: false
    });

    expect(result.current.gardenInputs.isLoading).toBe(false);
    expect(mocks.getGardenInputCatalog).not.toHaveBeenCalled();
    expect(mocks.getAnomalyCatalogSummaries).not.toHaveBeenCalled();
  });

  it('asks once for each catalog and keeps only the active items', async () => {
    const { result } = renderCatalogs(BOTH);

    await waitFor(() => expect(result.current.anomalies.isLoading).toBe(false));
    await waitFor(() =>
      expect(result.current.gardenInputs.isLoading).toBe(false)
    );
    expect(mocks.getGardenInputCatalog).toHaveBeenCalledTimes(1);
    expect(mocks.getAnomalyCatalogSummaries).toHaveBeenCalledTimes(1);
    expect(result.current.gardenInputs.items).toEqual([NETTLE]);
    expect([...result.current.anomalies.bySlug.keys()]).toEqual(['mildiu']);
  });

  it('asks only for the catalog that is needed', async () => {
    const { result } = renderCatalogs({
      gardenInputs: false,
      anomalies: true
    });

    await waitFor(() => expect(result.current.anomalies.isLoading).toBe(false));
    expect(mocks.getGardenInputCatalog).not.toHaveBeenCalled();
  });

  it('keeps one catalog when the other fails and retries it', async () => {
    mocks.getGardenInputCatalog.mockRejectedValueOnce(new Error('boom'));

    const { result } = renderCatalogs(BOTH);

    await waitFor(() =>
      expect(result.current.gardenInputs.error).toBeInstanceOf(Error)
    );
    await waitFor(() => expect(result.current.anomalies.items).toHaveLength(1));
    expect(result.current.anomalies.error).toBeNull();

    result.current.gardenInputs.retry();

    await waitFor(() =>
      expect(result.current.gardenInputs.items).toEqual([NETTLE])
    );
    expect(result.current.gardenInputs.error).toBeNull();
  });
});
