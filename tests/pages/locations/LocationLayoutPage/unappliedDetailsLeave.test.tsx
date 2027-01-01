import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  applyDetails,
  cardDay,
  changeCardDay,
  discardChanges,
  type GardenPage,
  openGardenWithCrops,
  SAVED_CROPS,
  selectCrops,
  sentUpdates,
  stubTouchScreen,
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

const { threeWeeksAgo, yesterday } = SOWING_DAYS;
const EXIT_PATH = '/plants';
const EXIT_TEXT = 'PLANTS';

function openGardenWithExit(): Promise<GardenPage> {
  return openGardenWithCrops(SAVED_CROPS, {
    exits: [{ path: EXIT_PATH, element: <p>{EXIT_TEXT}</p> }]
  });
}

async function openSheetWithTouchedDay(): Promise<GardenPage> {
  stubTouchScreen();
  const page = await openGardenWithExit();
  await page.user.click(namedButton('Cerrar catálogo de plantas'));
  await selectCrops(page, TOMATO_NAME);
  await page.user.click(namedButton(/^1 cultivo/));
  await changeCardDay(threeWeeksAgo);
  return page;
}

async function openWithTouchedDay(day: string = threeWeeksAgo) {
  const page = await openGardenWithExit();
  await selectCrops(page, TOMATO_NAME);
  await changeCardDay(day);
  return page;
}

async function leave({ router }: GardenPage): Promise<void> {
  await act(async () => {
    await router?.navigate(EXIT_PATH);
  });
}

function closesTabWithWarning(): boolean {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

describe('LocationLayoutPage - leaving with unapplied crop details', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('follows with the question about the unsaved plan with the data in it', async () => {
    const page = await openWithTouchedDay();

    await leave(page);

    const prompt = await screen.findByRole('alertdialog');
    expect(screen.queryByText(EXIT_TEXT)).not.toBeInTheDocument();
    await page.user.click(
      within(prompt).getByRole('button', { name: /^Descartar/ })
    );
    expect(await screen.findByText(EXIT_TEXT)).toBeInTheDocument();
  });

  it('leaves at once with the value that was already saved', async () => {
    const page = await openWithTouchedDay();
    await applyDetails(page);
    await changeCardDay(yesterday);

    await leave(page);

    expect(await screen.findByText(EXIT_TEXT)).toBeInTheDocument();
    expect(sentUpdates()).toEqual([]);
  });

  it('stays and shows the error of the data', async () => {
    const page = await openWithTouchedDay('');

    await leave(page);

    expect(cardDay()).toHaveFocus();
    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');

    await leave(page);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.queryByText(EXIT_TEXT)).not.toBeInTheDocument();
  });

  it('stays in the plan with the error when another tab is opened', async () => {
    const page = await openWithTouchedDay('');

    await page.user.click(screen.getByRole('tab', { name: 'Clima' }));

    expect(screen.getByRole('tab', { name: 'Plano' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(cardDay()).toHaveFocus();
    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
  });

  it('forgets the exit that was cancelled when the data is undone', async () => {
    const page = await openWithTouchedDay('');
    await leave(page);

    await page.user.click(namedButton('Deshacer'));

    expect(cardDay()).toHaveValue(yesterday);
    expect(screen.queryByText(EXIT_TEXT)).not.toBeInTheDocument();
  });

  it('warns before closing the tab only with unapplied data', async () => {
    const page = await openWithTouchedDay();
    expect(closesTabWithWarning()).toBe(true);

    await changeCardDay(yesterday);

    expect(closesTabWithWarning()).toBe(false);
    expect(page.router?.state.location.pathname).not.toBe(EXIT_PATH);
  });

  it('discards the only unapplied data with the button of the plan', async () => {
    const page = await openWithTouchedDay();
    expect(savePlantingButton()).toBeEnabled();

    await discardChanges(page);

    expect(cardDay()).toHaveValue(yesterday);
    expect(savePlantingButton()).toBeDisabled();
    expect(namedButton('Descartar cambios')).toBeDisabled();
  });

  it('undoes only a status changed after the data', async () => {
    const page = await openWithTouchedDay();
    await page.user.selectOptions(
      screen.getByRole('combobox', { name: /^Estado de/ }),
      'growing'
    );
    expect(savePlantingButton()).toHaveTextContent('(2)');

    await page.user.click(namedButton(/^Deshacer/));

    expect(savePlantingButton()).toHaveTextContent('(1)');
    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });

  it('saves from the bar of the phone with one press', async () => {
    const page = await openSheetWithTouchedDay();
    const saveButtons = screen.getAllByRole('button', { name: /^Guardar/ });
    expect(saveButtons.length).toBeGreaterThan(1);

    await page.user.click(saveButtons[saveButtons.length - 1]);

    await waitFor(() => expect(sentUpdates()).toHaveLength(1));
  });
});
