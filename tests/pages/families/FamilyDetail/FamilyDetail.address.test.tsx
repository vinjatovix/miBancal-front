import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import FamilyDetail from '../../../../src/pages/families/FamilyDetail/FamilyDetail';
import {
  getFamilyById,
  getFamilyForEdit,
  updateFamily
} from '../../../../src/services/families.service';
import { familyKeys } from '../../../../src/shared/reactQuery/familyKeys';
import { ADMIN_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import type { Family } from '../../../../src/types/Family';
import { buildFamily } from '../../../fixtures/families/buildFamily';
import { createDeferred } from '../../../test-utils/createDeferred';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';
import { itKeepsOneAddressPerRecord } from '../../../test-utils/recordAddressCases';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/families.service', () => ({
  getFamilyById: vi.fn(),
  getFamilyForEdit: vi.fn(),
  updateFamily: vi.fn()
}));
vi.mock('../../../../src/services/plants.service', () => ({
  getFamilyPlants: vi.fn(() =>
    Promise.resolve({
      data: [],
      pagination: { page: 1, limit: 25, totalPages: 0, totalItems: 0 }
    })
  )
}));

const family = buildFamily({
  slug: 'amarilidáceas',
  name: 'amarilidáceas',
  shortDescription: 'Familia de plantas con bulbo.'
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getFamilyForEdit).mockResolvedValue({ family, etag: '"1"' });
});

describe('FamilyDetail address', () => {
  itKeepsOneAddressPerRecord({
    page: <FamilyDetail />,
    routePath: '/families/:id',
    record: family,
    idPath: `/families/${family.id}`,
    primaryPath: '/families/amarilid%C3%A1ceas',
    recordName: family.name,
    recordTitle: 'Amarilidáceas · MiBancal',
    recordDescription: 'Familia de plantas con bulbo.',
    notFoundTitle: 'Familia no encontrada',
    readRecord: vi.mocked(getFamilyById),
    readForEdit: vi.mocked(getFamilyForEdit),
    toEditorQueryKey: (key) => familyKeys.detail(key)
  });
});

describe('FamilyDetail address after saving', () => {
  it('replaces the id with the slug without a loader when the slug stays the same', async () => {
    const user = userEvent.setup();
    vi.mocked(getFamilyById).mockResolvedValue(family);
    vi.mocked(updateFamily).mockResolvedValue({ family, etag: '"2"' });
    const queryClient = createTestQueryClient();
    const queryKey = familyKeys.detail(family.id);
    const reading = createDeferred<Family>();
    vi.mocked(getFamilyById).mockReturnValueOnce(reading.promise);
    queryClient.setQueryData(queryKey, family);
    await queryClient.invalidateQueries({ queryKey });
    const { router } = renderWithProviders(<FamilyDetail />, {
      route: `/families/${family.id}`,
      path: '/families/:id',
      initialToken: ADMIN_TEST_TOKEN,
      queryClient,
      exits: []
    });
    await user.click(await screen.findByRole('button', { name: 'Editar' }));
    reading.resolve(family);

    await user.click(
      await screen.findByRole('button', { name: 'Guardar cambios' })
    );

    await waitFor(() =>
      expect(router?.state.location.pathname).toBe(
        '/families/amarilid%C3%A1ceas'
      )
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(vi.mocked(getFamilyById)).not.toHaveBeenCalledWith(family.slug);
  });

  it('replaces the address with the new slug', async () => {
    const user = userEvent.setup();
    const renamed = buildFamily({ slug: 'liliáceas', name: 'Liliáceas' });
    vi.mocked(getFamilyById).mockImplementation((idOrSlug) =>
      Promise.resolve(idOrSlug === renamed.slug ? renamed : family)
    );
    vi.mocked(updateFamily).mockResolvedValue({
      family: renamed,
      etag: '"2"'
    });
    const { router } = renderWithProviders(<FamilyDetail />, {
      route: '/families/amarilid%C3%A1ceas',
      path: '/families/:id',
      initialToken: ADMIN_TEST_TOKEN,
      exits: []
    });
    await user.click(await screen.findByRole('button', { name: 'Editar' }));

    await user.click(
      await screen.findByRole('button', { name: 'Guardar cambios' })
    );

    await waitFor(() =>
      expect(router?.state.location.pathname).toBe('/families/lili%C3%A1ceas')
    );
    expect(router?.state.historyAction).toBe('REPLACE');
    expect(
      await screen.findByRole('heading', { name: /liliáceas/i })
    ).toBeInTheDocument();
  });
});
