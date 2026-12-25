import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CARD_NAME,
  correctDay,
  loadedCardDay,
  openGardenWithCrops,
  queryDetailsCard,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  stubTouchScreen,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  namedButton,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { freezeToday, SOWING_DAYS } from '../../../test-utils/sowingDayPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
});

vi.mock('../../../../src/services/beds.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

vi.mock('../../../../src/services/plants.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => {
    const mocks = await import('../../../test-utils/layoutServiceMocks');
    return {
      ...(await importOriginal<object>()),
      ...mocks.buildPlantInstancesServiceMock()
    };
  }
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const COUNT = /^2 cultivos/;
const DISMISS_DISTANCE = 120;

function detailsSheet(): HTMLElement {
  return screen.getByRole('dialog', { name: CARD_NAME });
}

function swipeDown(): void {
  const zone = detailsSheet().querySelector('.layout-context-panel__drag-zone');
  if (!zone) throw new Error('The sheet has no drag zone');
  fireEvent.pointerDown(zone, { clientY: 0, pointerId: 1 });
  fireEvent.pointerUp(zone, { clientY: DISMISS_DISTANCE, pointerId: 1 });
}

function pressBackdrop(): void {
  const backdrop = document.querySelector(
    '.layout-context-panel__backdrop-button'
  );
  if (!backdrop) throw new Error('The sheet has no backdrop');
  fireEvent.click(backdrop);
}

async function openWithTwoCrops(): Promise<GardenPage> {
  const page = await openGardenWithCrops();
  await page.user.click(namedButton('Cerrar catálogo de plantas'));
  await selectCrops(page, TOMATO_NAME, 'Pimiento');
  return page;
}

describe('LocationLayoutPage - crop details on touch', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    stubTouchScreen();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('opens the details from the count and corrects both crops', async () => {
    const page = await openWithTwoCrops();
    expect(queryDetailsCard()).not.toBeInTheDocument();
    expect(namedButton(COUNT)).toHaveAttribute('aria-expanded', 'false');

    await page.user.click(namedButton(COUNT));

    expect(namedButton(COUNT)).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(detailsSheet()).getByRole('heading', { name: CARD_NAME })
    ).toHaveFocus();
    await correctDay(page, SOWING_DAYS.threeWeeksAgo);
    await saveSuccessfully(page);
    expect(sentUpdates().map(({ sownAt }) => sownAt)).toEqual([
      SOWING_DAYS.threeWeeksAgo,
      SOWING_DAYS.threeWeeksAgo
    ]);
  });

  it.each<[string, (page: GardenPage) => Promise<void> | void]>([
    [
      'the button',
      ({ user }) =>
        user.click(
          within(detailsSheet()).getByRole('button', { name: 'Cerrar ventana' })
        )
    ],
    ['the backdrop', pressBackdrop],
    ['a swipe', swipeDown],
    ['Escape', ({ user }) => user.keyboard('{Escape}')]
  ])(
    'closes with %s, keeps the selection and gives the focus back',
    async (_way, close) => {
      const page = await openWithTwoCrops();
      await page.user.click(namedButton(COUNT));
      await loadedCardDay();

      await close(page);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(namedButton(COUNT)).toHaveFocus();
      expect(namedButton(COUNT)).toHaveAttribute('aria-expanded', 'false');
    }
  );

  it('does not open by itself with the next selection', async () => {
    const page = await openWithTwoCrops();
    await page.user.click(namedButton(COUNT));
    await page.user.click(namedButton('Limpiar selección'));

    await selectCrops(page, TOMATO_NAME);

    expect(queryDetailsCard()).not.toBeInTheDocument();
  });
});
