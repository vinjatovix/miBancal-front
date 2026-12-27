import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CROP_DETAILS_STATUSES } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import LocationLayoutContextPanel from '../../../../../src/pages/locations/LocationLayoutPage/components/LocationLayoutContextPanel';
import {
  buildFieldControl,
  buildSeedlingControl
} from '../../../../test-utils/cropDetailsCardProps';
import {
  CARD_NAME,
  openGardenWithCrops,
  queryDetailsCard,
  selectCrops,
  stubTouchScreen,
  TOMATO_NAME
} from '../../../../test-utils/cropDetailsPage';
import {
  namedButton,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../../test-utils/layoutInteractionPage';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
});

vi.mock('../../../../../src/services/beds.service', async () => {
  const mocks = await import('../../../../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

vi.mock('../../../../../src/services/plants.service', async () => {
  const mocks = await import('../../../../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock(
  '../../../../../src/services/plantInstances.service',
  async (importOriginal) => {
    const mocks = await import('../../../../test-utils/layoutServiceMocks');
    return {
      ...(await importOriginal<object>()),
      ...mocks.buildPlantInstancesServiceMock()
    };
  }
);

vi.mock('../../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const CATALOG_NAME = 'Catálogo botánico';
const COUNT = /^1 cultivo/;

function renderOpenDetails({
  isAsking,
  close
}: {
  readonly isAsking: boolean;
  readonly close: () => void;
}) {
  const field = buildFieldControl();
  renderWithProviders(
    <LocationLayoutContextPanel
      isPlanting
      isPosition={false}
      isMobile
      editor={{ mode: 'plants', placedBeds: [], unplacedBeds: [] } as never}
      placement={
        {
          selectedCrops: [],
          cropDetails: {
            cropIds: new Set(['crop']),
            crops: [],
            status: CROP_DETAILS_STATUSES.ready,
            error: null,
            retry: vi.fn()
          }
        } as never
      }
      cropDetails={
        {
          form: {
            seedling: buildSeedlingControl(),
            sowingDay: field,
            seedLot: field,
            variety: field,
            notes: field,
            today: '2026-12-25'
          },
          panel: { isOpen: true, isSheet: true, close },
          question: { isAsking }
        } as never
      }
    />
  );
  return { user: userEvent.setup() };
}

function panelNames(): readonly (string | null)[] {
  return [...document.querySelectorAll('.layout-context-panel')].map((panel) =>
    panel.getAttribute('aria-label')
  );
}

describe('LocationLayoutContextPanel - crop details', () => {
  beforeEach(stubLayoutPage);
  afterEach(restoreLayoutPage);

  it('swaps the docked catalogue for the details in landscape', async () => {
    stubTouchScreen({ landscape: true });
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    expect(panelNames()).toEqual([CATALOG_NAME]);
    expect(queryDetailsCard()).not.toBeInTheDocument();
    expect(namedButton(COUNT)).not.toHaveAttribute('aria-haspopup');

    await page.user.click(namedButton(COUNT));
    expect(panelNames()).toEqual([CARD_NAME]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await page.user.click(namedButton(COUNT));
    expect(panelNames()).toEqual([CATALOG_NAME]);
  });

  it('shows nothing after closing the details with the catalogue closed', async () => {
    stubTouchScreen();
    const page = await openGardenWithCrops();
    await page.user.click(namedButton('Cerrar catálogo de plantas'));
    await selectCrops(page, TOMATO_NAME);
    expect(namedButton(COUNT)).toHaveAttribute('aria-haspopup', 'dialog');

    await page.user.click(namedButton(COUNT));
    expect(panelNames()).toEqual([CARD_NAME]);
    await page.user.click(namedButton('Cerrar ventana'));

    expect(panelNames()).toEqual([]);
    expect(namedButton(CATALOG_NAME)).toBeVisible();
  });

  it.each([
    { isAsking: false, closes: 1 },
    { isAsking: true, closes: 0 }
  ])(
    'closes $closes times with Escape when the question is $isAsking',
    async ({ isAsking, closes }) => {
      stubTouchScreen();
      const close = vi.fn();
      const { user } = renderOpenDetails({ isAsking, close });

      await user.keyboard('{Escape}');

      expect(close).toHaveBeenCalledTimes(closes);
    }
  );

  it('keeps the card above the catalogue with a fine pointer', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);

    expect(panelNames()).toEqual([CATALOG_NAME]);
    const card = queryDetailsCard();
    const search = screen.getByRole('searchbox');
    expect(card?.compareDocumentPosition(search)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });
});
