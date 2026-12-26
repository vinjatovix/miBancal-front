import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import PlantCreatePage from '../../../src/pages/plants/PlantCreatePage';
import { listFamilyItemsResponse } from '../../fixtures/families/listFamilyItems';
import { buildPlant } from '../../fixtures/plants/buildPlant';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import { stubFetchOk } from '../../test-utils/stubFetch';

async function fillRequired(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    screen.getByLabelText(/nombre común principal/i),
    'Hierbabuena'
  );
  await user.type(
    screen.getByLabelText(/nombre científico/i),
    'Mentha spicata'
  );
  await user.selectOptions(
    screen.getByRole('combobox', { name: /familia botánica/i }),
    await screen.findByRole('option', { name: /amarilidáceas/i })
  );
  await user.click(screen.getAllByRole('button', { name: 'Mar' })[0]);
  await user.type(
    screen.getByLabelText(/url de la fotografía/i),
    'https://example.com/hierbabuena.jpg'
  );
}

describe('PlantCreatePage address', () => {
  it.each([
    ['its slug', 'menta ñ', '/plants/menta%20%C3%B1'],
    ['its id without a slug', undefined, '/plants/created-plant']
  ])('opens the created plant by %s', async (_case, slug, expectedPath) => {
    const user = userEvent.setup();
    stubFetchOk(listFamilyItemsResponse);
    const { router } = renderWithProviders(<PlantCreatePage />, {
      route: '/plants/new',
      path: '/plants/new',
      exits: [{ path: '/plants/:slug', element: null }]
    });
    await fillRequired(user);
    stubFetchOk(buildPlant({ id: 'created-plant', slug }), { ETag: '"1"' });

    await user.click(screen.getByRole('button', { name: /guardar|crear/i }));

    await waitFor(() =>
      expect(router?.state.location.pathname).toBe(expectedPath)
    );
  });
});
