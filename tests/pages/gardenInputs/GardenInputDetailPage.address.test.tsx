import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import GardenInputDetailPage from '../../../src/pages/gardenInputs/GardenInputDetail/GardenInputDetailPage';
import {
  getGardenInput,
  getGardenInputWithMeta
} from '../../../src/services/gardenInputs.service';
import { gardenInputKeys } from '../../../src/shared/reactQuery/gardenInputKeys';
import { buildGardenInput } from '../../fixtures/gardenInputs/gardenInputFixtures';
import { canonicalUrls } from '../../test-utils/canonicalUrls';
import { itKeepsOneAddressPerRecord } from '../../test-utils/recordAddressCases';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

vi.mock('../../../src/services/gardenInputs.service', () => ({
  getGardenInput: vi.fn(),
  getGardenInputWithMeta: vi.fn()
}));
vi.mock('../../../src/services/anomalies.service', () => ({
  getAnomalyList: vi.fn(() =>
    Promise.resolve({
      data: [],
      pagination: { page: 1, limit: 100, totalItems: 0, totalPages: 0 }
    })
  )
}));

const gardenInput = buildGardenInput({
  slug: 'purín ortiga',
  name: 'purín de ortiga',
  description: 'Fermentación de hojas frescas.'
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getGardenInputWithMeta).mockResolvedValue({
    gardenInput,
    etag: '"1"'
  });
});

describe('GardenInputDetailPage address', () => {
  itKeepsOneAddressPerRecord({
    page: <GardenInputDetailPage />,
    routePath: '/garden-inputs/:slug',
    record: gardenInput,
    idPath: `/garden-inputs/${gardenInput.id}`,
    primaryPath: '/garden-inputs/pur%C3%ADn%20ortiga',
    recordName: gardenInput.name,
    recordTitle: 'Purín de ortiga · MiBancal',
    recordDescription: 'Fermentación de hojas frescas.',
    notFoundTitle: 'Insumo no encontrado',
    readRecord: vi.mocked(getGardenInput),
    readForEdit: vi.mocked(getGardenInputWithMeta),
    toEditorQueryKey: (key) => gardenInputKeys.detail(key, 'editorial')
  });

  it('keeps the address of a record opened by its slug', async () => {
    vi.mocked(getGardenInput).mockResolvedValue(gardenInput);

    const { router, queryClient } = renderWithProviders(
      <GardenInputDetailPage />,
      {
        route: '/garden-inputs/pur%C3%ADn%20ortiga',
        path: '/garden-inputs/:slug',
        exits: []
      }
    );
    const openedEntry = router?.state.location.key;
    await screen.findByRole('heading', {
      level: 1,
      name: new RegExp(gardenInput.name, 'i')
    });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    expect(router?.state.location).toMatchObject({
      pathname: '/garden-inputs/pur%C3%ADn%20ortiga',
      key: openedEntry
    });
    expect(vi.mocked(getGardenInput)).toHaveBeenCalledExactlyOnceWith(
      gardenInput.slug
    );
    expect(canonicalUrls()).toEqual([
      'https://www.mibancal.app/garden-inputs/pur%C3%ADn%20ortiga'
    ]);
  });
});
