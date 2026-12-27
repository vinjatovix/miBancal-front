import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PlantDetail from '../../../../src/pages/plants/PlantDetail/PlantDetail';
import {
  getPlantById,
  getPlantForEdit
} from '../../../../src/services/plants.service';
import { plantKeys } from '../../../../src/shared/reactQuery/plantKeys';
import { buildPlant } from '../../../fixtures/plants/buildPlant';
import { canonicalUrls } from '../../../test-utils/canonicalUrls';
import { itKeepsOneAddressPerRecord } from '../../../test-utils/recordAddressCases';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn(),
  getPlantForEdit: vi.fn()
}));
vi.mock('../../../../src/services/bookmarks.service', () => ({
  getBookmarkedPlantIds: vi.fn(() => Promise.resolve(new Set()))
}));
vi.mock('../../../../src/services/plantLikes.service', () => ({
  checkPlantLike: vi.fn(() => Promise.resolve({ liked: false }))
}));
vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelations: vi.fn(() =>
    Promise.resolve({
      data: [],
      pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
    })
  )
}));
vi.mock('../../../../src/services/families.service', () => ({
  getFamilyList: vi.fn(() => Promise.resolve([]))
}));
vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn(() => Promise.resolve([]))
}));

const plant = buildPlant({ slug: 'menta ñ' });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getPlantForEdit).mockResolvedValue({ plant, etag: '"1"' });
});

describe('PlantDetail address', () => {
  itKeepsOneAddressPerRecord({
    page: <PlantDetail />,
    routePath: '/plants/:slug',
    record: plant,
    idPath: `/plants/${plant.id}`,
    primaryPath: '/plants/menta%20%C3%B1',
    recordName: plant.identity.name.primary,
    recordTitle: 'Perejil (Petroselinum crispum) · MiBancal',
    recordDescription:
      'Perejil (Petroselinum crispum). Siembra: enero-septiembre. Cosecha: marzo-noviembre. Meses del hemisferio norte, con cuidados, plagas y asociaciones.',
    notFoundTitle: 'Planta no encontrada',
    readRecord: vi.mocked(getPlantById),
    readForEdit: vi.mocked(getPlantForEdit),
    toEditorQueryKey: (key) => plantKeys.detail(key, 'admin')
  });

  it('keeps the id of a plant with an empty slug', async () => {
    const plantWithEmptySlug = buildPlant({ slug: '' });
    vi.mocked(getPlantById).mockResolvedValue(plantWithEmptySlug);

    const { router, queryClient } = renderWithProviders(<PlantDetail />, {
      route: `/plants/${plantWithEmptySlug.id}`,
      path: '/plants/:slug',
      exits: []
    });
    const openedEntry = router?.state.location.key;
    await screen.findByTestId('section-calendario');
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    expect(router?.state.location).toMatchObject({
      pathname: `/plants/${plantWithEmptySlug.id}`,
      key: openedEntry
    });
    expect(canonicalUrls()).toEqual([
      `https://www.mibancal.app/plants/${plantWithEmptySlug.id}`
    ]);
  });
});
