import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../src/services/plantInstances.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  cardDay,
  changeCardDay,
  cropNode,
  openGardenWithCrops,
  SAVED_NOTICE,
  saveChanges,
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

const { today, threeWeeksAgo, yesterday, nextYear } = SOWING_DAYS;
const UNDO = /^Deshacer/;
const REDO = /^Rehacer/;
const RETIRE = /^Retirar/;
const TRANSPLANT = /^Trasplantar/;
const DUPLICATE = /^Duplicar/;
const DELETE = /^Eliminar/;
const CORRECTED = { id: GARDEN_IDS.tomato, version: 1, sownAt: threeWeeksAgo };

async function openWithTouchedDay(day: string = threeWeeksAgo) {
  const page = await openGardenWithCrops();
  await selectCrops(page, TOMATO_NAME);
  await changeCardDay(day);
  return page;
}

function firstRetirementDay(): string | null {
  return within(screen.getByRole('dialog'))
    .getByLabelText('Día de fin')
    .getAttribute('min');
}

describe('LocationLayoutPage - actions with unapplied crop details', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('saves the correction with one click', async () => {
    const page = await openWithTouchedDay();
    expect(savePlantingButton()).toHaveTextContent('(1)');

    await saveChanges(page);
    await screen.findByText(SAVED_NOTICE);
    expect(sentUpdates()).toEqual([CORRECTED]);
  });

  it('saves the corrections of two crops together', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, 'Pimiento');
    await changeCardDay(threeWeeksAgo);
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay(threeWeeksAgo);
    expect(savePlantingButton()).toHaveTextContent('(2)');

    await saveSuccessfully(page);

    expect(
      vi
        .mocked(batchUpdatePlantInstances)
        .mock.calls.map(([{ items }]) => items.map(({ id }) => id))
    ).toEqual([[GARDEN_IDS.pepper, GARDEN_IDS.tomato]]);
  });

  it('undoes the data of the card in one step and recovers it', async () => {
    const page = await openWithTouchedDay();
    expect(namedButton(REDO)).toBeDisabled();

    await page.user.click(namedButton(UNDO));

    expect(cardDay()).toHaveValue(yesterday);
    expect(savePlantingButton()).toBeDisabled();
    expect(namedButton(UNDO)).toBeDisabled();

    await page.user.click(namedButton(REDO));
    expect(cardDay()).toHaveValue(threeWeeksAgo);
    await saveSuccessfully(page);
    expect(sentUpdates()).toEqual([CORRECTED]);
  });

  it('does not redo over data that is being written', async () => {
    const page = await openWithTouchedDay();
    await page.user.click(namedButton(UNDO));
    expect(namedButton(REDO)).toBeEnabled();

    await changeCardDay(today);

    expect(namedButton(REDO)).toBeDisabled();
  });

  it('counts once a crop that is corrected again', async () => {
    const page = await openWithTouchedDay();
    await page.user.click(namedButton(/^Limpiar/));
    await selectCrops(page, TOMATO_NAME);

    await changeCardDay(today);

    expect(savePlantingButton()).toHaveTextContent('(1)');
  });

  it('undoes and redoes the data of a crop that is not saved yet', async () => {
    const page = await openGardenWithCrops([]);
    await showCatalog(page.user);
    await page.user.click(namedButton('Sembrar Albahaca'));
    setDay(yesterday);
    tapAt({ x: 50, y: 100 });
    await selectCrops(page, 'Albahaca');
    await changeCardDay(threeWeeksAgo);
    expect(savePlantingButton()).toHaveTextContent('(1)');

    await page.user.click(namedButton(UNDO));
    expect(cardDay()).toHaveValue(yesterday);
    expect(savePlantingButton()).toHaveTextContent('(1)');

    await page.user.click(namedButton(REDO));
    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });

  it('leaves the earlier step alone when the data ends as it was', async () => {
    const page = await openWithTouchedDay();
    await page.user.click(namedButton(/^Limpiar/));
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay(today);
    await changeCardDay(threeWeeksAgo);

    await page.user.click(namedButton(UNDO));

    expect(cardDay()).toHaveValue(yesterday);
    expect(namedButton(UNDO)).toBeDisabled();
  });

  it('takes a day that is not valid away when undoing', async () => {
    const page = await openWithTouchedDay('');

    await page.user.click(namedButton(UNDO));

    expect(cardDay()).toHaveValue(yesterday);
    expect(namedButton(UNDO)).toBeDisabled();
  });

  it('does not save data with an error and shows it on the card', async () => {
    const page = await openWithTouchedDay('');

    await saveChanges(page);

    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
    expect(cardDay()).toHaveFocus();
    expect(sentUpdates()).toEqual([]);
  });

  it('opens the retirement from the corrected day', async () => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(RETIRE));

    expect(firstRetirementDay()).toBe(threeWeeksAgo);
  });

  it('explains why a crop with a future day cannot be retired', async () => {
    const page = await openWithTouchedDay(nextYear);

    await page.user.click(namedButton(RETIRE));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/^1 cultivo no se retira porque entra/)
    ).not.toHaveLength(0);
  });

  it('asks to save before transplanting the corrected crop', async () => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(TRANSPLANT));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      within(
        screen.getByRole('region', { name: 'Notificaciones del sistema' })
      ).getByText('Guarda o descarta los cambios antes de trasplantar')
    ).toBeInTheDocument();
  });

  it('duplicates the crop and keeps the correction', async () => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(DUPLICATE));
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([CORRECTED]);
    const [[request], ...others] = vi.mocked(batchPlacePlantInstances).mock
      .calls;
    expect(others).toEqual([]);
    expect(request.items.map(({ sownAt }) => sownAt)).toEqual([today]);
  });

  it('applies and deletes, and undoing recovers the corrected crop', async () => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(DELETE));
    expect(
      screen.queryByRole('button', { name: new RegExp(`^${TOMATO_NAME}`) })
    ).not.toBeInTheDocument();

    await page.user.click(namedButton(UNDO));
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([CORRECTED]);
    expect(batchRemovePlantInstances).not.toHaveBeenCalled();
  });

  it('deletes with the keyboard and undoes it in two steps', async () => {
    const page = await openWithTouchedDay();
    cropNode(TOMATO_NAME).focus();

    await page.user.keyboard('{Delete}');
    await page.user.click(namedButton(UNDO));
    await selectCrops(page, TOMATO_NAME);
    expect(cardDay()).toHaveValue(threeWeeksAgo);
    await page.user.click(namedButton(UNDO));

    expect(cardDay()).toHaveValue(yesterday);
    expect(namedButton(UNDO)).toBeDisabled();
  });
});
