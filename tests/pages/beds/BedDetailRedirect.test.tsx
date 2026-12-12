import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../src/i18n/core/t';
import '../../../src/i18n/messages/beds';
import BedDetailRedirect from '../../../src/pages/beds/BedDetailRedirect/BedDetailRedirect';
import {
  getBedById,
  getBedForEdit,
  updateBed
} from '../../../src/services/beds.service';
import { getLocationList } from '../../../src/services/locations.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { ToastProvider } from '../../../src/shared/toast/ToastContext';
import { VALID_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import { buildBed } from '../../fixtures/beds/buildBed';
import { buildLocation } from '../../fixtures/locations/buildLocation';
import { createTestQueryClient } from '../../test-utils/createTestQueryClient';

vi.mock('../../../src/services/beds.service', () => ({
  getBedById: vi.fn(),
  getBedForEdit: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../src/services/locations.service', () => ({
  getLocationList: vi.fn()
}));

const mockedGetBedById = vi.mocked(getBedById);
const mockedGetBedForEdit = vi.mocked(getBedForEdit);
const mockedUpdateBed = vi.mocked(updateBed);
const mockedGetLocationList = vi.mocked(getLocationList);

const unplacedBed = buildBed({
  id: 'bed-2',
  name: 'Bancal Sur',
  locationId: null,
  location: null
});

function CurrentLocation() {
  const location = useLocation();
  return <div>{`at:${location.pathname}${location.search}`}</div>;
}

function renderRedirect(bedId: string) {
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>
        <ToastProvider>
          <MemoryRouter initialEntries={[`/beds/${bedId}`]}>
            <Routes>
              <Route path="/beds/:id" element={<BedDetailRedirect />} />
              <Route path="/beds" element={<CurrentLocation />} />
              <Route
                path="/locations/:id/layout"
                element={<CurrentLocation />}
              />
            </Routes>
          </MemoryRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
  return userEvent.setup();
}

beforeEach(() => {
  vi.clearAllMocks();
  setStoredToken(VALID_TEST_TOKEN);
  mockedGetLocationList.mockResolvedValue({
    data: [buildLocation({ id: 'loc-9', name: 'Huerto Norte' })],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 1 }
  });
});

afterEach(() => {
  clearStoredToken();
});

describe('BedDetailRedirect', () => {
  it('shows the loader while the bed loads', () => {
    mockedGetBedById.mockReturnValue(new Promise(() => undefined));

    renderRedirect('bed-1');

    expect(screen.getByText(t('bed.detail.loading'))).toBeInTheDocument();
  });

  it('redirects a placed bed to its location layout', async () => {
    mockedGetBedById.mockResolvedValue(
      buildBed({ id: 'bed-1', locationId: 'loc-9' })
    );

    renderRedirect('bed-1');

    expect(
      await screen.findByText('at:/locations/loc-9/layout?bed=bed-1')
    ).toBeInTheDocument();
  });

  it('explains that a bed without location has no plan editor yet', async () => {
    mockedGetBedById.mockResolvedValue(unplacedBed);

    renderRedirect('bed-2');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: t('bed.detail.no_location_title', { name: 'Bancal Sur' })
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(t('bed.detail.no_location_description'))
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: t('bed.detail.back_to_list') })
    ).toHaveAttribute('href', '/beds');
  });

  it('opens the edit dialog from the assign location button', async () => {
    mockedGetBedById.mockResolvedValue(unplacedBed);
    mockedGetBedForEdit.mockResolvedValue({ bed: unplacedBed, etag: '"e1"' });
    const user = renderRedirect('bed-2');

    await user.click(
      await screen.findByRole('button', {
        name: t('bed.detail.assign_location')
      })
    );

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('goes to the layout once a location is assigned', async () => {
    const placed = { ...unplacedBed, locationId: 'loc-9' };
    mockedGetBedById.mockResolvedValueOnce(unplacedBed);
    mockedGetBedById.mockResolvedValue(placed);
    mockedGetBedForEdit.mockResolvedValue({ bed: unplacedBed, etag: '"e1"' });
    mockedUpdateBed.mockResolvedValue({ bed: placed, etag: '"e2"' });
    const user = renderRedirect('bed-2');

    await user.click(
      await screen.findByRole('button', {
        name: t('bed.detail.assign_location')
      })
    );
    await screen.findByRole('option', { name: 'Huerto Norte' });
    await user.selectOptions(
      screen.getByLabelText(t('bed.form.location_label')),
      'loc-9'
    );
    await user.click(
      screen.getByRole('button', { name: t('bed.edit.submit') })
    );

    expect(
      await screen.findByText('at:/locations/loc-9/layout?bed=bed-2')
    ).toBeInTheDocument();
  });

  it('shows not found with a link to the beds list on 404', async () => {
    mockedGetBedById.mockRejectedValue(new ApiError('Not found', 404));

    renderRedirect('bed-3');

    expect(
      await screen.findByRole('heading', {
        name: t('bed.detail.not_found_title')
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: t('bed.detail.back_to_list') })
    ).toHaveAttribute('href', '/beds');
  });

  it('shows the error response and retries on other errors', async () => {
    mockedGetBedById.mockRejectedValueOnce(new ApiError('Boom', 500));
    mockedGetBedById.mockResolvedValue(
      buildBed({ id: 'bed-4', locationId: 'loc-9' })
    );
    const user = renderRedirect('bed-4');

    await user.click(
      await screen.findByRole('button', { name: t('errors.actions.retry') })
    );

    await waitFor(() => {
      expect(mockedGetBedById).toHaveBeenCalledTimes(2);
    });
    expect(
      await screen.findByText('at:/locations/loc-9/layout?bed=bed-4')
    ).toBeInTheDocument();
  });
});
