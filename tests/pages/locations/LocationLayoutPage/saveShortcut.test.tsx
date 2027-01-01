import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchUpdatePlantInstances } from '../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  applyDetails,
  cardDay,
  changeCardDay,
  openGardenWithCrops,
  SAVED_NOTICE,
  saveChanges,
  selectCrops,
  sentUpdates,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  chooseOrigin,
  ORIGIN_NAMES
} from '../../../test-utils/cropOriginField';
import {
  FIELD_LABELS,
  loadedCardField
} from '../../../test-utils/cropTextsPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  startCatalogDrag,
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

const { threeWeeksAgo } = SOWING_DAYS;
const MODIFIERS = [
  ['Ctrl', { ctrlKey: true }],
  ['Command', { metaKey: true }]
] as const;

function opensBrowserDialog(
  modifier: { readonly ctrlKey?: true; readonly metaKey?: true } = {
    ctrlKey: true
  },
  target: Element = document.activeElement ?? document.body
): boolean {
  return pressKey('s', modifier, target);
}

async function expectNothingSent(): Promise<void> {
  await act(async () => undefined);
  expect(sentUpdates()).toEqual([]);
}

async function openWithTouchedDay() {
  const page = await openGardenWithCrops();
  await selectCrops(page, TOMATO_NAME);
  await changeCardDay(threeWeeksAgo);
  return page;
}

describe('LocationLayoutPage - save shortcut', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each(MODIFIERS)(
    'saves the notes that are being written with %s',
    async (_name, modifier) => {
      const page = await openGardenWithCrops();
      await selectCrops(page, TOMATO_NAME);
      const notes = await loadedCardField(FIELD_LABELS.notes);
      await page.user.clear(notes);
      await page.user.type(notes, 'Con tutor');
      expect(notes).toHaveFocus();

      expect(opensBrowserDialog(modifier)).toBe(false);

      await screen.findByText(SAVED_NOTICE);
      expect(sentUpdates()).toEqual([
        { id: GARDEN_IDS.tomato, version: 1, notes: 'Con tutor' }
      ]);
    }
  );

  it('saves the origin that has just been chosen', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await loadedCardField(FIELD_LABELS.notes);
    await chooseOrigin(page.user, ORIGIN_NAMES.seed);

    expect(opensBrowserDialog()).toBe(false);

    await screen.findByText(SAVED_NOTICE);
    expect(sentUpdates()).toEqual([
      { id: GARDEN_IDS.tomato, version: 1, sownHere: true }
    ]);
  });

  it('saves nothing without changes', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);

    expect(opensBrowserDialog()).toBe(false);

    await expectNothingSent();
  });

  it('shows the error of the data and saves nothing', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay('');

    expect(opensBrowserDialog()).toBe(false);

    await waitFor(() =>
      expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra')
    );
    await expectNothingSent();
  });

  it('saves nothing behind a modal dialog', async () => {
    const page = await openWithTouchedDay();
    await page.user.click(namedButton('Atajos de teclado'));

    expect(opensBrowserDialog()).toBe(false);

    await expectNothingSent();
  });

  it('stays away from the browser while a transplant is open', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await page.user.click(namedButton(/^Trasplantar/));

    expect(opensBrowserDialog()).toBe(false);
  });

  it('saves nothing while a plant of the catalogue is dragged', async () => {
    const page = await openWithTouchedDay();
    await page.user.click(namedButton(/^Limpiar/));
    await showCatalog(page.user);
    startCatalogDrag('Albahaca', 'plant-2');

    expect(opensBrowserDialog()).toBe(false);

    await expectNothingSent();
  });

  it('sends the data of the card once when it is pressed twice', async () => {
    await openWithTouchedDay();

    act(() => {
      opensBrowserDialog();
      opensBrowserDialog();
    });

    await screen.findByText(SAVED_NOTICE);
    expect(batchUpdatePlantInstances).toHaveBeenCalledOnce();
  });

  it('keeps the data in the plan when the server fails and saves it later', async () => {
    await openWithTouchedDay();
    vi.mocked(batchUpdatePlantInstances).mockRejectedValueOnce(
      new ApiError('Unavailable', 503)
    );

    opensBrowserDialog();
    await waitFor(() =>
      expect(savePlantingButton()).toHaveTextContent('Guardar cambios')
    );
    await waitFor(() => expect(savePlantingButton()).toBeEnabled());
    expect(cardDay()).toHaveValue(threeWeeksAgo);
    opensBrowserDialog();

    await screen.findByText(SAVED_NOTICE);
    const tomato = { id: GARDEN_IDS.tomato, version: 1, sownAt: threeWeeksAgo };
    expect(sentUpdates()).toEqual([tomato, tomato]);
  });

  it('sends the changes once while they are being saved', async () => {
    const page = await openWithTouchedDay();
    await applyDetails(page);
    vi.mocked(batchUpdatePlantInstances).mockReturnValue(
      new Promise(() => undefined)
    );
    await saveChanges(page);

    expect(opensBrowserDialog()).toBe(false);

    await act(async () => undefined);
    expect(batchUpdatePlantInstances).toHaveBeenCalledOnce();
  });

  it('leaves the shortcut to the browser outside the plan', async () => {
    const page = await openGardenWithCrops();
    await page.user.click(
      screen.getByRole('tab', { name: 'Plagas y enfermedades' })
    );

    expect(opensBrowserDialog()).toBe(true);
  });

  it('keeps undo in a text field for the field', async () => {
    const page = await openWithTouchedDay();
    await page.user.click(await loadedCardField(FIELD_LABELS.notes));

    expect(
      pressKey('z', { ctrlKey: true }, document.activeElement ?? document.body)
    ).toBe(true);

    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });
});
