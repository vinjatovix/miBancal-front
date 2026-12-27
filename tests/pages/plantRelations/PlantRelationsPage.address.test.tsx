import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import PlantRelationsPage from '../../../src/pages/plantRelations/PlantRelationsPage';
import { getPlantById } from '../../../src/services/plants.service';
import { buildPaginatedPlantRelationsResponse } from '../../fixtures/plantRelations/buildPlantRelation';
import { buildPlant } from '../../fixtures/plants/buildPlant';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

vi.mock('../../../src/services/plants.service', () => ({
  getPlantById: vi.fn(),
  getPlantList: vi.fn()
}));
vi.mock('../../../src/services/plantRelations.service', () => ({
  getPlantRelations: vi.fn(() =>
    Promise.resolve(buildPaginatedPlantRelationsResponse([]))
  )
}));

describe('PlantRelationsPage address', () => {
  it('links to the chosen plant by its slug', async () => {
    const plant = buildPlant({ slug: 'menta ñ' });
    vi.mocked(getPlantById).mockResolvedValue(plant);

    renderWithProviders(<PlantRelationsPage />, {
      route: `/plant-relations?plantId=${plant.id}`,
      path: '/plant-relations'
    });

    expect(
      await screen.findByRole('link', {
        name: new RegExp(plant.identity.name.primary, 'i')
      })
    ).toHaveAttribute('href', '/plants/menta%20%C3%B1');
  });
});
