import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PlantDetail from '../../../../src/pages/plants/PlantDetail/PlantDetail';
import {
  getPlantById,
  getPlantForEdit,
  updatePlant
} from '../../../../src/services/plants.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import type { Plant } from '../../../../src/types/Plants/Plant';
import { ADMIN_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildPlant } from '../../../fixtures/plants/buildPlant';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn(),
  getPlantForEdit: vi.fn(),
  updatePlant: vi.fn()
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

const plant = buildPlant({ slug: 'mentha-spicata' });

async function saveAs(updated: Plant) {
  const user = userEvent.setup();
  vi.mocked(updatePlant).mockResolvedValue({ plant: updated, etag: '"2"' });
  const { router } = renderWithProviders(<PlantDetail />, {
    route: `/plants/${plant.slug}`,
    path: '/plants/:slug',
    initialToken: ADMIN_TEST_TOKEN,
    exits: []
  });
  await user.click(await screen.findByRole('button', { name: 'Editar' }));
  const save = await screen.findByRole('button', { name: 'Guardar cambios' });
  const seenTitles: string[] = [];
  const observer = new MutationObserver(() => {
    const title = document.querySelector('.not-found__title')?.textContent;
    if (title) seenTitles.push(title);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  await user.click(save);
  await screen.findByRole('button', { name: 'Editar' });
  observer.disconnect();
  return { router, seenTitles };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getPlantForEdit).mockResolvedValue({ plant, etag: '"1"' });
});

describe('PlantDetail after saving', () => {
  it('opens the new address when the slug changes', async () => {
    const renamed = buildPlant({ slug: 'mentha ×piperita' });
    vi.mocked(getPlantById).mockImplementation((key) => {
      if (key === renamed.slug) return Promise.resolve(renamed);
      return vi.mocked(updatePlant).mock.calls.length > 0
        ? Promise.reject(new ApiError('Not found', 404))
        : Promise.resolve(plant);
    });

    const { router, seenTitles } = await saveAs(renamed);

    await waitFor(() =>
      expect(router?.state.location.pathname).toBe(
        '/plants/mentha%20%C3%97piperita'
      )
    );
    expect(router?.state.historyAction).toBe('REPLACE');
    expect(await screen.findByTestId('section-calendario')).toBeInTheDocument();
    expect(seenTitles).toEqual([]);
  });

  it('reads the plant again when the slug stays the same', async () => {
    const updated = buildPlant({
      slug: plant.slug,
      identity: {
        ...plant.identity,
        name: { ...plant.identity.name, primary: 'Menta renovada' }
      }
    });
    vi.mocked(getPlantById).mockImplementation(() =>
      Promise.resolve(
        vi.mocked(updatePlant).mock.calls.length > 0 ? updated : plant
      )
    );

    const { router } = await saveAs(updated);

    expect(router?.state.location.pathname).toBe(`/plants/${plant.slug}`);
    expect(router?.state.historyAction).toBe('POP');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Menta renovada' })
    ).toBeInTheDocument();
  });
});
