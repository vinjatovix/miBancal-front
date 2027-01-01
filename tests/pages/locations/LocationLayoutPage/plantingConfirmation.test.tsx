import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getEveryCultivationLogPage } from '../../../../src/services/cultivationLog.service';
import { batchUpdatePlantInstances } from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { createDeferred } from '../../../test-utils/createDeferred';
import {
  CARD_NAME,
  clickCrops,
  loadedCardDay,
  openGardenWithCrops,
  queryDetailsCard,
  SAVED_BASIL,
  SAVED_PEPPER,
  SAVED_TOMATO,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  stubTouchScreen,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  cardField,
  changeCardField,
  FIELD_LABELS
} from '../../../test-utils/cropTextsPage';
import { flushBatchedReads } from '../../../test-utils/flushBatchedReads';
import {
  namedButton,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import {
  confirmPlantingButton,
  PLANTING_BLOCKED_BY_CHANGES,
  queryConfirmPlantingButton,
  serveSeedlingLog
} from '../../../test-utils/plantingConfirmationPage';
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

vi.mock('../../../../src/services/cultivationLog.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildCultivationLogServiceMock();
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
  getAllSeedLotsByPlant: vi.fn(),
  getSeedLot: vi.fn()
}));

const { threeWeeksAgo, yesterday, nextYear } = SOWING_DAYS;
const PEPPER_NAME = 'Pimiento';
const NOTED = '1 plantón anotado en el cuaderno';

const PLANTED_TOMATO = {
  ...SAVED_TOMATO,
  sownAt: threeWeeksAgo,
  boughtSeedling: { plantedAt: yesterday, nursery: 'Vivero Sol' }
} as const;
const PLANNED_PEPPER = {
  ...SAVED_PEPPER,
  sownAt: threeWeeksAgo,
  boughtSeedling: { plantedAt: nextYear }
} as const;
const CONFIRMED_TOMATO = {
  id: PLANTED_TOMATO.id,
  version: PLANTED_TOMATO.version,
  boughtSeedling: { plantedAt: yesterday }
};

async function openGardenWithLog(notedIds: readonly string[] = []) {
  const page = await openGardenWithCrops([
    PLANTED_TOMATO,
    PLANNED_PEPPER,
    SAVED_BASIL
  ]);
  serveSeedlingLog(page, notedIds);
  return page;
}

async function openSheetOfTomato() {
  stubTouchScreen();
  const page = await openGardenWithLog();
  await page.user.click(namedButton('Cerrar catálogo de plantas'));
  await selectCrops(page, TOMATO_NAME);
  await page.user.click(namedButton(/^1 cultivo/));
  return page;
}

async function expectNoConfirmation(): Promise<void> {
  await loadedCardDay();
  await flushBatchedReads();
  expect(queryConfirmPlantingButton()).not.toBeInTheDocument();
}

describe('LocationLayoutPage - confirming a planting', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
    vi.mocked(getAllSeedLotsByPlant).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('notes a seedling of yesterday, tells it and stops offering it', async () => {
    const page = await openGardenWithLog();
    await selectCrops(page, TOMATO_NAME);

    await page.user.click(await confirmPlantingButton());

    expect(await screen.findByText(NOTED)).toBeInTheDocument();
    await waitFor(() =>
      expect(queryConfirmPlantingButton()).not.toBeInTheDocument()
    );
    expect(sentUpdates()).toEqual([CONFIRMED_TOMATO]);
  });

  it('does not offer a seedling that is already noted', async () => {
    const page = await openGardenWithLog([PLANTED_TOMATO.id]);
    await selectCrops(page, TOMATO_NAME);
    await waitFor(() =>
      expect(getEveryCultivationLogPage).toHaveBeenCalledOnce()
    );

    await expectNoConfirmation();
  });

  it('does not offer a seedling planned for a day to come', async () => {
    const page = await openGardenWithLog();
    await selectCrops(page, PEPPER_NAME);

    await expectNoConfirmation();
    expect(getEveryCultivationLogPage).not.toHaveBeenCalled();
  });

  it('is blocked while a nursery is being written', async () => {
    const page = await openGardenWithLog();
    await selectCrops(page, TOMATO_NAME);
    await confirmPlantingButton();
    await changeCardField(FIELD_LABELS.nursery, 'Vivero Lu');

    const button = await confirmPlantingButton();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(PLANTING_BLOCKED_BY_CHANGES)).toBeVisible();
    await page.user.click(button);

    expect(batchUpdatePlantInstances).not.toHaveBeenCalled();
  });

  it('confirms only the seedlings of a mixed selection whose day has come', async () => {
    const page = await openGardenWithLog();
    await selectCrops(page, TOMATO_NAME, PEPPER_NAME);

    const button = await confirmPlantingButton();
    expect(button).toHaveAccessibleDescription(
      'Para anotar en el cuaderno: 1 plantón, 24 de diciembre'
    );
    await page.user.click(button);
    await screen.findByText(NOTED);

    expect(sentUpdates()).toEqual([CONFIRMED_TOMATO]);
  });

  it('can be repeated after a network failure', async () => {
    const page = await openGardenWithLog();
    await selectCrops(page, TOMATO_NAME);
    vi.mocked(batchUpdatePlantInstances).mockRejectedValueOnce(
      new NetworkError(new TypeError('Failed to fetch'))
    );

    await page.user.click(await confirmPlantingButton());
    expect(await screen.findByText('Sin confirmar: Suelo')).toBeInTheDocument();
    await waitFor(async () =>
      expect(await confirmPlantingButton()).not.toHaveAttribute('aria-disabled')
    );
    await page.user.click(await confirmPlantingButton());

    expect(await screen.findByText(NOTED)).toBeInTheDocument();
    expect(sentUpdates()).toEqual([CONFIRMED_TOMATO, CONFIRMED_TOMATO]);
  });

  it('leaves the focus on the plant search when the selection ends after confirming', async () => {
    const page = await openGardenWithLog();
    await selectCrops(page, TOMATO_NAME);
    (await confirmPlantingButton()).focus();
    await page.user.keyboard('{Enter}');
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: CARD_NAME })).toHaveFocus()
    );

    await page.user.keyboard('{Escape}');

    await waitFor(() => expect(queryDetailsCard()).not.toBeInTheDocument());
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });

  it('stays blocked when the card is opened again while it confirms', async () => {
    const response =
      createDeferred<Awaited<ReturnType<typeof batchUpdatePlantInstances>>>();
    const page = await openGardenWithLog();
    vi.mocked(batchUpdatePlantInstances).mockReturnValueOnce(response.promise);
    await selectCrops(page, TOMATO_NAME);
    await page.user.click(await confirmPlantingButton());
    await page.user.keyboard('{Escape}');
    expect(queryDetailsCard()).not.toBeInTheDocument();

    clickCrops(TOMATO_NAME);
    const button = await confirmPlantingButton();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await page.user.click(button);
    response.resolve({ data: [] });

    expect(await screen.findByText(NOTED)).toBeInTheDocument();
    expect(sentUpdates()).toEqual([CONFIRMED_TOMATO]);
  });

  it('keeps and saves what is written while it confirms', async () => {
    const page = await openGardenWithLog();
    const serve = vi.mocked(batchUpdatePlantInstances).getMockImplementation();
    const turn = createDeferred<void>();
    vi.mocked(batchUpdatePlantInstances).mockImplementationOnce(
      async (request) => {
        await turn.promise;
        return serve?.(request) ?? { data: [] };
      }
    );
    await selectCrops(page, TOMATO_NAME);
    await page.user.click(await confirmPlantingButton());
    await changeCardField(FIELD_LABELS.nursery, 'Vivero Luna');
    turn.resolve();
    await screen.findByText(NOTED);
    await waitFor(() =>
      expect(queryConfirmPlantingButton()).not.toBeInTheDocument()
    );

    expect(cardField(FIELD_LABELS.nursery)).toHaveValue('Vivero Luna');
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      CONFIRMED_TOMATO,
      {
        id: PLANTED_TOMATO.id,
        version: PLANTED_TOMATO.version + 1,
        boughtSeedling: { nursery: 'Vivero Luna' }
      }
    ]);
  });

  it('confirms from the sheet of a touch screen', async () => {
    const page = await openSheetOfTomato();

    await page.user.click(await confirmPlantingButton());

    expect(await screen.findByText(NOTED)).toBeInTheDocument();
  });

  it('is blocked in the sheet of a touch screen while a nursery is being written', async () => {
    const page = await openSheetOfTomato();
    await confirmPlantingButton();
    await changeCardField(FIELD_LABELS.nursery, 'Vivero Lu');

    const button = await confirmPlantingButton();
    expect(screen.getByText(PLANTING_BLOCKED_BY_CHANGES)).toBeVisible();
    await page.user.click(button);

    expect(batchUpdatePlantInstances).not.toHaveBeenCalled();
  });
});
