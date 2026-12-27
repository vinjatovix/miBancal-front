import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import AnomalyCreatePage from '../../../src/pages/anomalies/AnomalyCreatePage';
import { createAnomaly } from '../../../src/services/anomalies.service';
import { buildAnomaly } from '../../fixtures/anomalies/buildAnomaly';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

vi.mock('../../../src/services/anomalies.service', () => ({
  createAnomaly: vi.fn()
}));
vi.mock('../../../src/services/gardenInputs.service', () => ({
  getGardenInputList: vi.fn(() =>
    Promise.resolve({
      data: [],
      pagination: { page: 1, limit: 100, totalItems: 0, totalPages: 0 }
    })
  )
}));

describe('AnomalyCreatePage address', () => {
  it('opens the created anomaly by its slug', async () => {
    const user = userEvent.setup();
    vi.mocked(createAnomaly).mockResolvedValue({
      anomaly: buildAnomaly({ slug: 'araña roja' }),
      etag: '"v1"'
    });
    const { router } = renderWithProviders(<AnomalyCreatePage />, {
      route: '/anomalies/new',
      path: '/anomalies/new',
      exits: [{ path: '/anomalies/:slug', element: null }]
    });
    await user.type(screen.getByLabelText(/^Nombre común/), 'Araña roja');
    await user.type(screen.getByLabelText(/^Slug para URL/), 'arana-roja');
    await user.selectOptions(screen.getByLabelText(/^Categoría/), 'pest');

    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(router?.state.location.pathname).toBe(
        '/anomalies/ara%C3%B1a%20roja'
      )
    );
  });
});
