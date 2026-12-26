import { act, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import MainLayout from '../../../src/components/layout/MainLayout';
import GardenInputDetailPage from '../../../src/pages/gardenInputs/GardenInputDetail/GardenInputDetailPage';
import { getGardenInput } from '../../../src/services/gardenInputs.service';
import type { GardenInput } from '../../../src/types/GardenInput/GardenInput';
import { buildGardenInput } from '../../fixtures/gardenInputs/gardenInputFixtures';
import { canonicalUrls } from '../../test-utils/canonicalUrls';
import { createDeferred } from '../../test-utils/createDeferred';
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

describe('MainLayout canonical URL', () => {
  it('keeps a single canonical URL between a record and its list', async () => {
    const gardenInput = buildGardenInput({ slug: 'purin-ortiga' });
    const reading = createDeferred<GardenInput>();
    vi.mocked(getGardenInput).mockReturnValue(reading.promise);
    const { router } = renderWithProviders(null, {
      route: '/garden-inputs/purin-ortiga',
      path: '/unused',
      exits: [
        {
          element: <MainLayout />,
          children: [
            { path: '/garden-inputs', element: null },
            {
              path: '/garden-inputs/:slug',
              element: <GardenInputDetailPage />
            }
          ]
        }
      ]
    });

    expect(canonicalUrls()).toEqual([]);

    reading.resolve(gardenInput);
    await screen.findByRole('heading', { level: 1, name: gardenInput.name });

    expect(canonicalUrls()).toEqual([
      'https://www.mibancal.app/garden-inputs/purin-ortiga'
    ]);

    await act(async () => router?.navigate('/garden-inputs'));

    expect(canonicalUrls()).toEqual(['https://www.mibancal.app/garden-inputs']);
  });
});
