import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildLocationLayoutSummary,
  buildPlacedBed,
  buildUnplacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { stubTouchScreen } from '../../../test-utils/cropDetailsPage';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn(),
  updateLocationLayout: vi.fn()
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(new Map()),
  getPlantList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 0 }
  })
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const TRAY_TITLE = 'Elementos sin colocar';
const PLACE_BED = 'Colocar el bancal Bandeja en el plano';
const BED_ID = '55555555-5555-4555-8555-555555555552';
const PLACED_SIZE = { width: 200, height: 100 };

async function openPlan({ withGreenhouse = false } = {}) {
  vi.mocked(getLocationLayout).mockResolvedValue({
    etag: '"1"',
    layout: buildLocationLayout({
      location: buildLocationLayoutSummary({ width: 3000, height: 2000 }),
      placedBeds: [
        buildPlacedBed({
          id: '55555555-5555-4555-8555-555555555551',
          name: 'B1',
          ...PLACED_SIZE,
          position: { x: 0, y: 0 },
          rotation: 0
        })
      ],
      unplacedBeds: [
        buildUnplacedBed({
          id: BED_ID,
          name: 'Bandeja',
          width: 54,
          height: 28
        })
      ],
      greenhouses: withGreenhouse
        ? [buildGreenhouseSummary({ name: 'Norte', position: null })]
        : []
    })
  });
  renderWithProviders(<LocationLayoutPage />, {
    path: '/locations/:id/layout',
    route: '/locations/loc-1/layout'
  });
  await screen.findByRole('radio', { name: MODE_NAMES.read });
  return userEvent.setup();
}

function trayButton(count: number) {
  return screen.getByRole('button', { name: `Sin colocar ${count}` });
}

describe('placing from the unplaced list on a touch screen', () => {
  beforeEach(() => stubTouchScreen());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('counts beds and greenhouses and keeps the list folded', async () => {
    await openPlan({ withGreenhouse: true });

    expect(trayButton(2)).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: TRAY_TITLE })
    ).not.toBeInTheDocument();
  });

  it('places a bed in a free spot, selects it and lets it be saved', async () => {
    vi.mocked(updateLocationLayout).mockReturnValue(new Promise(() => {}));
    const user = await openPlan();

    await user.click(trayButton(1));
    const sheet = screen.getByRole('dialog', { name: TRAY_TITLE });
    await user.click(within(sheet).getByRole('button', { name: PLACE_BED }));

    expect(sheet).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Sin colocar/ })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: MODE_NAMES.position })
    ).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(updateLocationLayout).toHaveBeenCalledOnce());
    const request = JSON.stringify(
      vi.mocked(updateLocationLayout).mock.calls[0]
    );
    expect(request).toContain(BED_ID);
    expect(request).not.toContain('"position":{"x":0,"y":0}');
  });

  it('places a greenhouse from the list', async () => {
    const user = await openPlan({ withGreenhouse: true });

    await user.click(trayButton(2));
    await user.click(
      screen.getByRole('button', {
        name: 'Colocar el invernadero Norte'
      })
    );
    await user.click(
      screen.getByRole('button', { name: 'Deseleccionar invernadero' })
    );

    expect(trayButton(1)).toBeVisible();
    expect(
      screen.getByRole('radio', { name: MODE_NAMES.position })
    ).toBeChecked();
  });

  it('returns the focus to the button when the list is dismissed', async () => {
    const user = await openPlan();

    await user.click(trayButton(1));
    await user.keyboard('{Escape}');

    expect(
      screen.queryByRole('dialog', { name: TRAY_TITLE })
    ).not.toBeInTheDocument();
    expect(trayButton(1)).toHaveFocus();
  });

  it('hides the button while crops are being edited', async () => {
    const user = await openPlan();

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.plants }));

    expect(
      screen.queryByRole('button', { name: /^Sin colocar/ })
    ).not.toBeInTheDocument();
  });
});

describe('placing from the unplaced list with a mouse', () => {
  afterEach(() => vi.clearAllMocks());

  it('shows the list docked, without the button', async () => {
    await openPlan();

    expect(
      screen.getAllByRole('region', { name: TRAY_TITLE })[0]
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /^Sin colocar/ })
    ).not.toBeInTheDocument();
  });
});
