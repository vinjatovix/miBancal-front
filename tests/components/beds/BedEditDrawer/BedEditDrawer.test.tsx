import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import BedEditDrawer from '../../../../src/components/beds/BedEditDrawer/BedEditDrawer';
import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/beds';
import {
  getBedForEdit,
  updateBed
} from '../../../../src/services/beds.service';
import { getLocationList } from '../../../../src/services/locations.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { ToastProvider } from '../../../../src/shared/toast/ToastContext';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/beds.service', () => ({
  getBedForEdit: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationList: vi.fn()
}));

const mockedGetBedForEdit = vi.mocked(getBedForEdit);
const mockedUpdateBed = vi.mocked(updateBed);
const mockedGetLocationList = vi.mocked(getLocationList);

const unplacedBed = buildBed({
  id: 'bed-1',
  name: 'Bancal Sur',
  locationId: null,
  location: null
});

function renderDrawer() {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>
        <ToastProvider>
          <BedEditDrawer
            isOpen
            bedId="bed-1"
            onClose={onClose}
            onSaved={onSaved}
          />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
  return { user: userEvent.setup(), onSaved, onClose };
}

beforeEach(() => {
  vi.clearAllMocks();
  setStoredToken(VALID_TEST_TOKEN);
  mockedGetBedForEdit.mockResolvedValue({ bed: unplacedBed, etag: '"e1"' });
  mockedGetLocationList.mockResolvedValue({
    data: [buildLocation({ id: 'loc-1', name: 'Huerto Norte' })],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 1 }
  });
});

afterEach(() => {
  clearStoredToken();
});

describe('BedEditDrawer location', () => {
  it('assigns a location to a bed that has none', async () => {
    mockedUpdateBed.mockResolvedValue({
      bed: { ...unplacedBed, locationId: 'loc-1' },
      etag: '"e2"'
    });
    const { user, onSaved } = renderDrawer();

    await screen.findByRole('option', { name: 'Huerto Norte' });
    await user.selectOptions(
      screen.getByLabelText(t('bed.form.location_label')),
      'loc-1'
    );
    await user.click(
      screen.getByRole('button', { name: t('bed.edit.submit') })
    );

    await waitFor(() => {
      expect(mockedUpdateBed).toHaveBeenCalledWith(
        'bed-1',
        { locationId: 'loc-1' },
        '"e1"'
      );
    });
    expect(onSaved).toHaveBeenCalled();
  });

  it('requires a location before saving', async () => {
    const { user } = renderDrawer();

    await screen.findByRole('option', { name: 'Huerto Norte' });
    await user.click(
      screen.getByRole('button', { name: t('bed.edit.submit') })
    );

    expect(
      await screen.findByText(t('bed.form.errors.location_required'))
    ).toBeInTheDocument();
    expect(mockedUpdateBed).not.toHaveBeenCalled();
  });

  it('preselects the current location of a placed bed', async () => {
    mockedGetBedForEdit.mockResolvedValue({
      bed: buildBed({ id: 'bed-1', locationId: 'loc-1' }),
      etag: '"e1"'
    });
    renderDrawer();

    await screen.findByRole('option', { name: 'Huerto Norte' });

    expect(screen.getByLabelText(t('bed.form.location_label'))).toHaveValue(
      'loc-1'
    );
  });
});
