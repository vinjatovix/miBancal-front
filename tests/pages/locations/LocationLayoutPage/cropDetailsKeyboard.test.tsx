import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cardDay,
  cropNode,
  loadedCardDay,
  openGardenWithCrops,
  queryQuestion,
  SAVED_TOMATO,
  selectCrops,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  cardField,
  FIELD_LABELS,
  loadedCardField
} from '../../../test-utils/cropTextsPage';
import {
  MODE_NAMES,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { PRESSED } from '../../../test-utils/placeManyPage';
import { freezeToday } from '../../../test-utils/sowingDayPage';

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

const SHORTCUT_KEYS = 'vpsbmiduretfcna123';

describe('LocationLayoutPage - keyboard inside the crop details', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('types the letters of the shortcuts without running any', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await loadedCardDay();
    cardDay().focus();

    await page.user.keyboard(`${SHORTCUT_KEYS}{Delete}{Backspace}`);

    expect(cardDay()).toHaveFocus();
    expect(cropNode(TOMATO_NAME)).toBeInTheDocument();
    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
    expect(
      screen.getByRole('radio', { name: MODE_NAMES.plants })
    ).toBeChecked();
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(queryQuestion()).not.toBeInTheDocument();
  });

  it.each([FIELD_LABELS.variety, FIELD_LABELS.notes])(
    'writes the letters of the shortcuts in the field: %s',
    async (label) => {
      const page = await openGardenWithCrops([SAVED_TOMATO]);
      await selectCrops(page, TOMATO_NAME);
      await page.user.clear(await loadedCardField(label));

      await page.user.type(cardField(label), `${SHORTCUT_KEYS}x{Backspace}`);

      expect(cardField(label)).toHaveValue(SHORTCUT_KEYS);
      expect(cardField(label)).toHaveFocus();
      expect(cropNode(TOMATO_NAME)).toBeInTheDocument();
      expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
      expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }
  );

  it('runs the same shortcut from the crop', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await loadedCardDay();
    cropNode(TOMATO_NAME).focus();

    await page.user.keyboard('{Delete}');

    expect(savePlantingButton()).toHaveTextContent('(1)');
  });
});
