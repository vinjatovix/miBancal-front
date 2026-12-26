import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PlantCard from '../../../../src/pages/plants/PlantCard/PlantCard';
import { clearStoredToken } from '../../../../src/shared/auth/session';
import { buildPlantListItem } from '../../../fixtures/plants/buildPlantListItem';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/bookmarks.service', () => ({
  getBookmarkedPlantIds: vi.fn(() => Promise.resolve(new Set()))
}));

beforeEach(() => {
  clearStoredToken();
});

describe('PlantCard address', () => {
  it.each([
    ['its slug', 'menta ñ', '/plants/menta%20%C3%B1'],
    ['its id with an empty slug', '', '/plants/listed-plant'],
    ['its id without a slug', undefined, '/plants/listed-plant']
  ])('links to the plant by %s', (_case, slug, expectedPath) => {
    renderWithProviders(
      <PlantCard plant={buildPlantListItem({ id: 'listed-plant', slug })} />
    );

    expect(screen.getByRole('link')).toHaveAttribute('href', expectedPath);
  });
});
