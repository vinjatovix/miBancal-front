import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/anomalyOutlook';
import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getAnomalyOutlook,
  getLocationForEdit,
  getLocationLayout
} from '../../../../src/services/locations.service';
import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../../../src/types/Location/Location';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildAnomalyOutlook,
  buildEmergenceWindow,
  buildUnavailableAnomalyOutlook
} from '../../../fixtures/locations/buildAnomalyOutlook';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildLocationLayout } from '../../../fixtures/locations/buildLocationLayout';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  getAnomalyOutlook: vi.fn(),
  getLocationForEdit: vi.fn(),
  getLocationLayout: vi.fn(),
  updateLocation: vi.fn()
}));
vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn().mockResolvedValue([]),
  updateBed: vi.fn()
}));
vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));
vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(new Map())
}));
vi.mock('../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn(),
  getWeatherHistory: vi.fn()
}));

const OUTLOOK_NAME = 'Plagas y enfermedades';
const SHARED = {
  permission: LOCATION_PERMISSIONS.editor,
  ownerUsername: 'lucia'
};

function openOutlookAddress(detail: Partial<Location>) {
  vi.mocked(getLocationForEdit).mockResolvedValue({
    location: buildLocation({ id: 'loc-1', ...detail }),
    etag: '"1"'
  });
  renderWithProviders(<LocationLayoutPage />, {
    path: '/locations/:id/layout',
    route: '/locations/loc-1/layout?tab=plagas&scope=all',
    initialToken: VALID_TEST_TOKEN
  });
}

beforeEach(() => {
  vi.mocked(getLocationLayout).mockResolvedValue({
    layout: buildLocationLayout(),
    etag: '"1"'
  });
});

describe('Location pests and diseases tab of a shared location', () => {
  it('opens from its address with the pests of the location', async () => {
    vi.mocked(getAnomalyOutlook).mockResolvedValue(
      buildAnomalyOutlook({
        emergenceWindows: [
          buildEmergenceWindow({ slug: 'pulgon-verde', name: 'Pulgón verde' })
        ]
      })
    );

    openOutlookAddress(SHARED);

    expect(
      await screen.findByRole('tab', { name: OUTLOOK_NAME, selected: true })
    ).toBeVisible();
    const panel = await screen.findByRole('tabpanel', { name: OUTLOOK_NAME });
    expect(
      await within(panel).findByRole('article', { name: 'Pulgón verde' })
    ).toBeVisible();
  });

  it.each([
    ['an own', {}],
    ['a shared', SHARED]
  ])(
    'gives the reason when %s location has no coordinates',
    async (_kind, detail) => {
      vi.mocked(getAnomalyOutlook).mockResolvedValue(
        buildUnavailableAnomalyOutlook()
      );

      openOutlookAddress(detail);

      const panel = await screen.findByRole('tabpanel', { name: OUTLOOK_NAME });
      expect(
        await within(panel).findByText('Fija la ubicación en el mapa')
      ).toBeVisible();
    }
  );
});
