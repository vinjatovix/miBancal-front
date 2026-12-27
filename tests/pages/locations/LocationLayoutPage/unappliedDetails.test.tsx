import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchPlacePlantInstances,
  batchRemovePlantInstances
} from '../../../../src/services/plantInstances.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  answerQuestion,
  ANSWERS,
  cardDay,
  changeCardDay,
  cropNode,
  openGardenWithCrops,
  queryQuestion,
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

const { today, threeWeeksAgo, yesterday, nextYear } = SOWING_DAYS;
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

  it('applies and saves with the correction', async () => {
    const page = await openWithTouchedDay();
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');

    await saveChanges(page);
    expect(sentUpdates()).toEqual([]);
    await answerQuestion(page, ANSWERS.apply);

    await screen.findByText(SAVED_NOTICE);
    expect(sentUpdates()).toEqual([CORRECTED]);
  });

  it('discards and saves only the rest', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, 'Pimiento');
    await changeCardDay(threeWeeksAgo);
    await page.user.click(screen.getByRole('button', { name: ANSWERS.apply }));
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay(threeWeeksAgo);

    await saveChanges(page);
    await answerQuestion(page, ANSWERS.discard);

    await screen.findByText(SAVED_NOTICE);
    expect(sentUpdates().map(({ id }) => id)).toEqual([GARDEN_IDS.pepper]);
  });

  it('saves nothing after discarding without other changes', async () => {
    const page = await openWithTouchedDay();

    await saveChanges(page);
    await answerQuestion(page, ANSWERS.discard);

    expect(savePlantingButton()).toBeDisabled();
    expect(sentUpdates()).toEqual([]);
    expect(cardDay()).toHaveValue(yesterday);
  });

  it('keeps the data and saves nothing when the question is closed', async () => {
    const page = await openWithTouchedDay();

    await saveChanges(page);
    await page.user.keyboard('{Escape}');

    expect(queryQuestion()).not.toBeInTheDocument();
    expect(cardDay()).toHaveValue(threeWeeksAgo);
    expect(sentUpdates()).toEqual([]);
  });

  it('does not save data with an error and shows it on the card', async () => {
    const page = await openWithTouchedDay('');

    await saveChanges(page);
    await answerQuestion(page, ANSWERS.apply);

    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
    expect(cardDay()).toHaveFocus();
    expect(sentUpdates()).toEqual([]);
  });

  it.each([
    [ANSWERS.apply, threeWeeksAgo],
    [ANSWERS.discard, yesterday]
  ])('after %s opens the retirement from the day %s', async (answer, day) => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(RETIRE));
    await answerQuestion(page, answer);

    expect(firstRetirementDay()).toBe(day);
  });

  it('explains why a crop with a future day cannot be retired', async () => {
    const page = await openWithTouchedDay(nextYear);

    await page.user.click(namedButton(RETIRE));
    await answerQuestion(page, ANSWERS.apply);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.getAllByText(/^1 cultivo no se retira porque entra/)
    ).not.toHaveLength(0);
  });

  it('asks to save before transplanting the applied data', async () => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(TRANSPLANT));
    await answerQuestion(page, ANSWERS.apply);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      within(
        screen.getByRole('region', { name: 'Notificaciones del sistema' })
      ).getByText('Guarda o descarta los cambios antes de trasplantar')
    ).toBeInTheDocument();
  });

  it('opens the transplant after discarding', async () => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(TRANSPLANT));
    await answerQuestion(page, ANSWERS.discard);

    expect(
      screen.getByRole('dialog', { name: /^Trasplantar/ })
    ).toBeInTheDocument();
  });

  it.each([
    [ANSWERS.apply, [CORRECTED]],
    [ANSWERS.discard, []]
  ])('after %s duplicates the crop', async (answer, updates) => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(DUPLICATE));
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');
    await answerQuestion(page, answer);
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual(updates);
    const [[request], ...others] = vi.mocked(batchPlacePlantInstances).mock
      .calls;
    expect(others).toEqual([]);
    expect(request.items.map(({ sownAt }) => sownAt)).toEqual([today]);
  });

  it('applies and deletes, and undoing recovers the corrected crop', async () => {
    const page = await openWithTouchedDay();

    await page.user.click(namedButton(DELETE));
    expect(cropNode(TOMATO_NAME)).toBeInTheDocument();
    await answerQuestion(page, ANSWERS.apply);
    expect(
      screen.queryByRole('button', { name: new RegExp(`^${TOMATO_NAME}`) })
    ).not.toBeInTheDocument();

    await page.user.click(namedButton(/^Deshacer/));
    await saveSuccessfully(page);

    expect(sentUpdates()).toEqual([CORRECTED]);
    expect(batchRemovePlantInstances).not.toHaveBeenCalled();
  });

  it('asks with the keyboard shortcuts too', async () => {
    const page = await openWithTouchedDay();
    cropNode(TOMATO_NAME).focus();

    await page.user.keyboard('{Delete}');

    expect(queryQuestion()).toBeInTheDocument();
    expect(cropNode(TOMATO_NAME)).toBeInTheDocument();
  });
});
