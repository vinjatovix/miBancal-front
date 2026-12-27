import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AnomalyDetail from '../../../../src/pages/anomalies/AnomalyDetail/AnomalyDetail';
import {
  getAnomalyBySlug,
  getAnomalyForEdit
} from '../../../../src/services/anomalies.service';
import { anomalyKeys } from '../../../../src/shared/reactQuery/anomalyKeys';
import { buildAnomaly } from '../../../fixtures/anomalies/buildAnomaly';
import { canonicalUrls } from '../../../test-utils/canonicalUrls';
import { itKeepsOneAddressPerRecord } from '../../../test-utils/recordAddressCases';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyBySlug: vi.fn(),
  getAnomalyForEdit: vi.fn()
}));
vi.mock('../../../../src/services/gardenInputs.service', () => ({
  getGardenInputList: vi.fn(() =>
    Promise.resolve({
      data: [],
      pagination: { page: 1, limit: 100, totalItems: 0, totalPages: 0 }
    })
  )
}));

const anomaly = buildAnomaly({ slug: 'araña roja' });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getAnomalyForEdit).mockResolvedValue({ anomaly, etag: '"1"' });
});

describe('AnomalyDetail address', () => {
  itKeepsOneAddressPerRecord({
    page: <AnomalyDetail />,
    routePath: '/anomalies/:slug',
    record: anomaly,
    idPath: `/anomalies/${anomaly.id}`,
    primaryPath: '/anomalies/ara%C3%B1a%20roja',
    recordName: anomaly.name,
    recordTitle: 'Pulgón verde · MiBancal',
    recordDescription: 'Insecto chupador que debilita la planta.',
    notFoundTitle: 'Anomalía no encontrada',
    readRecord: vi.mocked(getAnomalyBySlug),
    readForEdit: vi.mocked(getAnomalyForEdit),
    toEditorQueryKey: (key) => anomalyKeys.detail(key, 'editorial')
  });

  it('keeps the address of a record opened by its slug', async () => {
    vi.mocked(getAnomalyBySlug).mockResolvedValue(anomaly);

    const { router, queryClient } = renderWithProviders(<AnomalyDetail />, {
      route: '/anomalies/ara%C3%B1a%20roja',
      path: '/anomalies/:slug',
      exits: []
    });
    const openedEntry = router?.state.location.key;
    await screen.findByRole('heading', {
      level: 1,
      name: new RegExp(anomaly.name, 'i')
    });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    expect(router?.state.location).toMatchObject({
      pathname: '/anomalies/ara%C3%B1a%20roja',
      key: openedEntry
    });
    expect(vi.mocked(getAnomalyBySlug)).toHaveBeenCalledExactlyOnceWith(
      anomaly.slug
    );
    expect(canonicalUrls()).toEqual([
      'https://www.mibancal.app/anomalies/ara%C3%B1a%20roja'
    ]);
  });
});
