import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import {
  applyDetails,
  cardDay,
  changeCardDay,
  chooseSelectTool,
  clickCrops,
  correctDay,
  detailsCard,
  loadedCardDay,
  openGardenWithCrops,
  queryDetailsCard,
  SAVED_PEPPER,
  SAVED_TOMATO,
  saveSuccessfully,
  selectCrops,
  sentUpdates,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { BED_NAMES, markUnplaced } from '../../../test-utils/placeManyPage';
import {
  freezeToday,
  setDay,
  SOWING_DAYS
} from '../../../test-utils/sowingDayPage';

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

const { threeWeeksAgo, yesterday, nextYear } = SOWING_DAYS;
const EMPTY_POINT = { x: 20, y: 200 };

describe('LocationLayoutPage - crop details card', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('corrects the sowing day of several saved crops and keeps it after reloading', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    expect(detailsCard()).toHaveTextContent('2 cultivos');
    expect(await loadedCardDay()).toHaveValue(yesterday);

    await correctDay(page, threeWeeksAgo);
    expect(savePlantingButton()).toHaveTextContent('(2)');
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual(
      expect.arrayContaining([
        { id: GARDEN_IDS.tomato, version: 1, sownAt: threeWeeksAgo },
        { id: GARDEN_IDS.pepper, version: 1, sownAt: threeWeeksAgo }
      ])
    );
    expect(sentUpdates()).toHaveLength(2);
    expect(await loadedCardDay()).toHaveValue(threeWeeksAgo);
  });

  it('undoes and redoes the correction in one step', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await correctDay(page, threeWeeksAgo);

    await page.user.click(namedButton(/^Deshacer/));
    expect(cardDay()).toHaveValue(yesterday);
    expect(savePlantingButton()).toBeDisabled();

    await page.user.click(namedButton(/^Rehacer/));
    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });

  it('shows several days as mixed until a new one is chosen', async () => {
    const page = await openGardenWithCrops([
      SAVED_TOMATO,
      { ...SAVED_PEPPER, sownAt: threeWeeksAgo }
    ]);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');

    const day = await loadedCardDay();
    expect(day).toHaveValue('');
    expect(day).toHaveAccessibleDescription('Varios valores');
  });

  it('corrects a new crop inside its creation', async () => {
    const page = await openGardenWithCrops([]);
    await showCatalog(page.user);
    await page.user.click(namedButton('Sembrar Albahaca'));
    setDay(yesterday);
    tapAt(EMPTY_POINT);
    await selectCrops(page, 'Albahaca');

    await correctDay(page, threeWeeksAgo);
    await saveSuccessfully(page);

    const [[request]] = vi.mocked(batchPlacePlantInstances).mock.calls;
    expect(request.items).toEqual([
      expect.objectContaining({ sownAt: threeWeeksAgo })
    ]);
    expect(sentUpdates()).toEqual([]);
  });

  it('corrects a crop that had no place in the same update that places it', async () => {
    const page = await openGardenWithCrops();
    await markUnplaced(page, BED_NAMES.ground, 1);
    expect(queryDetailsCard()).not.toBeInTheDocument();
    tapAt(EMPTY_POINT);
    await selectCrops(page, 'Albahaca');

    await correctDay(page, threeWeeksAgo);
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      {
        id: GARDEN_IDS.basil,
        version: 1,
        position: EMPTY_POINT,
        sownAt: threeWeeksAgo
      }
    ]);
  });

  it('corrects no crop when the day is later than a limit of one of them', async () => {
    const page = await openGardenWithCrops([
      SAVED_TOMATO,
      { ...SAVED_PEPPER, sownAt: threeWeeksAgo, germinatedAt: threeWeeksAgo }
    ]);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');

    await correctDay(page, yesterday);

    expect(within(detailsCard()).getByRole('alert').textContent).toBe(
      'Pimiento: la siembra no puede ser posterior al día en que brotó, el 4 de diciembre'
    );
    expect(cardDay()).toHaveFocus();
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');

    await applyDetails(page);
    expect(cardDay()).toHaveFocus();
  });

  it('names the position of the crop that blocks when several share the name', async () => {
    const page = await openGardenWithCrops([
      SAVED_TOMATO,
      {
        ...SAVED_TOMATO,
        id: GARDEN_IDS.pepper,
        position: { x: 50, y: 50 },
        sownAt: threeWeeksAgo,
        germinatedAt: threeWeeksAgo
      }
    ]);
    await chooseSelectTool(page);
    for (const [index, crop] of screen
      .getAllByRole('button', { name: /^Tomate Corazón de Buey en/ })
      .entries()) {
      fireEvent.click(crop, { shiftKey: index > 0 });
    }

    await correctDay(page, yesterday);

    expect(within(detailsCard()).getByRole('alert')).toHaveTextContent(
      /^Tomate Corazón de Buey en 50, 50 centímetros: la siembra/
    );
  });

  it('accepts a future day and says that the sowing is planned', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);

    await changeCardDay(nextYear);
    expect(cardDay()).toHaveAccessibleDescription(
      'Siembra prevista para el 4 de enero de 2027'
    );
    await applyDetails(page);
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, sownAt: nextYear }
    ]);
  });

  it('gives the saved day back when the changes are discarded', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await correctDay(page, threeWeeksAgo);

    await page.user.click(namedButton('Descartar cambios'));
    await page.user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: /^Descartar/
      })
    );

    await waitFor(() => expect(cardDay()).toHaveValue(yesterday));
    expect(sentUpdates()).toEqual([]);
  });

  it('shows no card without a selection', async () => {
    const page = await openGardenWithCrops();
    await chooseSelectTool(page);
    expect(queryDetailsCard()).not.toBeInTheDocument();

    clickCrops(TOMATO_NAME);
    expect(detailsCard()).toHaveTextContent('1 cultivo');
  });
});
