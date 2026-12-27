import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import FamilyCreatePage from '../../../src/pages/families/FamilyCreatePage';
import { buildFamily } from '../../fixtures/families/buildFamily';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import { stubFetchOk } from '../../test-utils/stubFetch';

describe('FamilyCreatePage address', () => {
  it('opens the created family by its slug', async () => {
    const user = userEvent.setup();
    stubFetchOk(buildFamily({ slug: 'liliáceas' }), { ETag: '"1"' });
    const { router } = renderWithProviders(<FamilyCreatePage />, {
      route: '/families/new',
      path: '/families/new',
      exits: [{ path: '/families/:id', element: null }]
    });
    await user.type(screen.getByLabelText(/nombre común/i), 'Liliáceas');
    await user.type(screen.getByLabelText(/nombre científico/i), 'Liliaceae');
    await user.type(
      screen.getByLabelText(/descripción corta/i),
      'Familia de plantas bulbosas'
    );
    await user.type(
      screen.getByLabelText(/aspectos destacados/i),
      'Órganos de reserva'
    );

    await user.click(screen.getByRole('button', { name: /guardar|crear/i }));

    await waitFor(() =>
      expect(router?.state.location.pathname).toBe('/families/lili%C3%A1ceas')
    );
  });
});
