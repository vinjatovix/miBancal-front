import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cardDay,
  changeCardDay,
  cropNode,
  detailsCard,
  openGardenWithCrops,
  SAVED_PEPPER,
  SAVED_TOMATO,
  saveChanges,
  selectCrops,
  sentUpdates,
  stubTouchScreen,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  ORIGIN_NAMES,
  originOption
} from '../../../test-utils/cropOriginField';
import {
  changePlantedDay,
  clickMark,
  plantedField,
  queryPlantedField
} from '../../../test-utils/cropSeedlingPage';
import {
  cardField,
  changeCardField,
  FIELD_LABELS,
  loadedCardField
} from '../../../test-utils/cropTextsPage';
import {
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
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
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const { threeWeeksAgo, yesterday, today } = SOWING_DAYS;
const UNDO = 'Deshacer los datos del cultivo';
const TOMATO_SEEDLING = {
  ...SAVED_TOMATO,
  sownAt: threeWeeksAgo,
  boughtSeedling: { plantedAt: yesterday }
};

function undoButtons(): readonly HTMLElement[] {
  return within(detailsCard()).queryAllByRole('button', { name: UNDO });
}

function undoButton(): HTMLElement {
  const [button, ...others] = undoButtons();
  expect(others).toEqual([]);
  return button;
}

function expectClean(): void {
  expect(undoButtons()).toEqual([]);
  expect(within(detailsCard()).queryByRole('alert')).not.toBeInTheDocument();
  expect(savePlantingButton()).toBeDisabled();
  expect(sentUpdates()).toEqual([]);
}

async function openTomato(
  crop: typeof SAVED_TOMATO = SAVED_TOMATO
): Promise<GardenPage> {
  const page = await openGardenWithCrops([crop]);
  await selectCrops(page, TOMATO_NAME);
  return page;
}

describe('LocationLayoutPage - undo next to the error of the card', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('appears only with the error and recovers the empty day', async () => {
    const page = await openTomato();
    await changeCardDay('');
    expect(undoButtons()).toEqual([]);
    await saveChanges(page);

    await page.user.click(undoButton());

    expect(cardDay()).toHaveValue(yesterday);
    expect(cardDay()).toHaveFocus();
    expectClean();
  });

  it('recovers every field of the card', async () => {
    const page = await openTomato();
    const { value: savedNotes } = (await loadedCardField(
      FIELD_LABELS.notes
    )) as HTMLTextAreaElement;
    await changeCardField(FIELD_LABELS.notes, 'Con tutor');
    await changeCardDay('');
    await saveChanges(page);

    await page.user.click(undoButton());

    expect(cardField(FIELD_LABELS.notes)).toHaveValue(savedNotes);
    expectClean();
  });

  it('recovers the planting day that is out of its limits', async () => {
    const page = await openTomato(TOMATO_SEEDLING);
    await waitFor(() => expect(plantedField()).toBeEnabled());
    changePlantedDay('2026-11-01');
    await saveChanges(page);
    expect(plantedField()).toBeInvalid();

    await page.user.click(undoButton());

    expect(plantedField()).toHaveValue(yesterday);
    expect(plantedField()).toHaveFocus();
    expectClean();
  });

  it('goes to the origin when the planting day disappears', async () => {
    const page = await openTomato();
    await clickMark(page);
    await saveChanges(page);
    expect(plantedField()).toHaveFocus();

    await page.user.click(undoButton());

    expect(queryPlantedField()).not.toBeInTheDocument();
    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
    expect(originOption(ORIGIN_NAMES.other)).toHaveFocus();
    expectClean();
  });

  it('goes to the first origin when the crops have several', async () => {
    const page = await openGardenWithCrops([TOMATO_SEEDLING, SAVED_PEPPER]);
    await selectCrops(page, TOMATO_NAME, 'Pimiento');
    await clickMark(page);
    changePlantedDay('');
    await saveChanges(page);

    await page.user.click(undoButton());

    expect(originOption(ORIGIN_NAMES.seed)).not.toBeChecked();
    expect(originOption(ORIGIN_NAMES.seed)).toHaveFocus();
    expectClean();
  });

  it('is shown once, next to the first error that is left', async () => {
    const page = await openTomato({ ...SAVED_TOMATO, variety: 'Rosa' });
    await changeCardField(FIELD_LABELS.variety, 'a'.repeat(101));
    await changeCardField(FIELD_LABELS.notes, 'a'.repeat(1001));
    await saveChanges(page);
    expect(cardField(FIELD_LABELS.variety)).toHaveFocus();
    expect(undoButton()).toBeVisible();

    await changeCardField(FIELD_LABELS.variety, 'Raf');
    await page.user.click(undoButton());

    expect(cardField(FIELD_LABELS.notes)).toHaveFocus();
    expect(cardField(FIELD_LABELS.variety)).toHaveValue('Rosa');
    expectClean();
  });

  it('keeps the plants when a deletion key is pressed on it', async () => {
    const page = await openTomato();
    await changeCardDay('');
    await saveChanges(page);
    const button = undoButton();
    act(() => button.focus());

    pressKey('Backspace', {}, button);
    pressKey('Delete', {}, button);

    expect(cropNode(TOMATO_NAME)).toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('lets the sheet be closed on touch', async () => {
    stubTouchScreen();
    const page = await openGardenWithCrops();
    await page.user.click(namedButton('Cerrar catálogo de plantas'));
    await selectCrops(page, TOMATO_NAME);
    await page.user.click(namedButton(/^1 cultivo/));
    await changeCardDay('');
    await page.user.keyboard('{Escape}');

    await page.user.click(undoButton());
    expect(cardDay()).toHaveFocus();
    await page.user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(sentUpdates()).toEqual([]);
  });

  it('undoes only the card and keeps the earlier step', async () => {
    const page = await openTomato();
    await changeCardDay(today);
    await page.user.click(namedButton(/^Limpiar/));
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay('');
    await saveChanges(page);

    await page.user.click(undoButton());

    expect(cardDay()).toHaveValue(today);
    expect(savePlantingButton()).toHaveTextContent('(1)');
  });
});
