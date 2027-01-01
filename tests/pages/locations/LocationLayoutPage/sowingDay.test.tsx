import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  ORIGIN_NAMES,
  originOption,
  originQuestion
} from '../../../test-utils/cropOriginField';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import {
  goToMode,
  moveTo,
  namedButton,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  markUnplaced,
  openGarden
} from '../../../test-utils/placeManyPage';
import {
  DAY_LABEL,
  DAY_REQUIRED,
  dayField,
  freezeToday,
  openEmptyGarden,
  savedSowingDays,
  SEEDS_LABEL,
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

const NOTIFICATIONS = 'Notificaciones del sistema';
const FIRST_POINT = { x: 20, y: 40 };
const SECOND_POINT = { x: 20, y: 200 };
const HOLE_POINT = { x: 250, y: 50 };

function drawRow(y: number): void {
  press({ x: 10, y });
  moveTo({ x: 110, y });
  release({ x: 110, y });
}

describe('LocationLayoutPage - sowing day', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('proposes today and sows on it', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));

    expect(dayField()).toHaveValue(SOWING_DAYS.today);
    tapAt(FIRST_POINT);

    expect(await savedSowingDays(user)).toEqual([SOWING_DAYS.today]);
  });

  it('sows every crop of a row on the chosen day', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    await user.click(namedButton('Hilera simple'));
    setDay(SOWING_DAYS.threeWeeksAgo);

    drawRow(40);

    const days = await savedSowingDays(user);
    expect(days.length).toBeGreaterThan(1);
    expect(new Set(days)).toEqual(new Set([SOWING_DAYS.threeWeeksAgo]));
  });

  it('keeps the day of each stroke', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));

    setDay(SOWING_DAYS.threeWeeksAgo);
    tapAt(FIRST_POINT);
    setDay(SOWING_DAYS.yesterday);
    tapAt(SECOND_POINT);

    expect(await savedSowingDays(user)).toEqual([
      SOWING_DAYS.threeWeeksAgo,
      SOWING_DAYS.yesterday
    ]);
  });

  it('keeps the day when another plant is chosen and after saving', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay(SOWING_DAYS.threeWeeksAgo);
    tapAt(FIRST_POINT);

    await user.click(namedButton('Cambiar planta'));
    await user.click(namedButton('Sembrar Pimiento'));
    expect(dayField()).toHaveValue(SOWING_DAYS.threeWeeksAgo);
    await savedSowingDays(user);

    expect(dayField()).toHaveValue(SOWING_DAYS.threeWeeksAgo);
  });

  it('keeps the day after discarding the changes', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay(SOWING_DAYS.threeWeeksAgo);
    tapAt(FIRST_POINT);

    await user.click(namedButton('Descartar cambios'));
    const dialog = screen.getByRole('alertdialog', {
      name: '¿Descartar cambios?'
    });
    await user.click(within(dialog).getByRole('button', { name: 'Descartar' }));

    expect(savePlantingButton()).toBeDisabled();
    expect(dayField()).toHaveValue(SOWING_DAYS.threeWeeksAgo);
  });

  it('goes back to today after leaving the sowing mode', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay(SOWING_DAYS.threeWeeksAgo);

    await goToMode(user, MODE_NAMES.position);
    await goToMode(user, MODE_NAMES.plants);
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));

    expect(dayField()).toHaveValue(SOWING_DAYS.today);
  });

  it('places nothing with an empty day and asks for one', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay('');
    expect(dayField()).toHaveAccessibleDescription(DAY_REQUIRED);
    expect(
      screen.queryByRole('region', { name: NOTIFICATIONS })
    ).not.toBeInTheDocument();

    tapAt(FIRST_POINT);

    const toasts = await screen.findByRole('region', { name: NOTIFICATIONS });
    expect(within(toasts).getByText(DAY_REQUIRED)).toBeInTheDocument();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('explains a future day and sows on it', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));

    setDay(SOWING_DAYS.nextYear);

    expect(dayField()).toHaveAccessibleDescription(
      'Siembra prevista para el 4 de enero de 2027'
    );
    tapAt(FIRST_POINT);
    expect(await savedSowingDays(user)).toEqual([SOWING_DAYS.nextYear]);
  });

  it('sows every seed of a hole on the chosen day', async () => {
    const user = await openEmptyGarden(GARDEN_IDS.seedbed);
    await user.click(namedButton('Sembrar Albahaca'));
    await waitFor(() =>
      expect(screen.getByLabelText(SEEDS_LABEL)).toBeEnabled()
    );
    fireEvent.change(screen.getByLabelText(SEEDS_LABEL), {
      target: { value: '3' }
    });
    setDay(SOWING_DAYS.threeWeeksAgo);

    tapAt(HOLE_POINT);

    expect(layoutCanvas().querySelectorAll('.hole-mark-node')).toHaveLength(1);
    expect(await savedSowingDays(user)).toEqual(
      Array(3).fill(SOWING_DAYS.threeWeeksAgo)
    );
  });

  it('hides the day while unplaced crops are marked', async () => {
    const page = await openGarden();
    await showCatalog(page.user);
    await page.user.click(namedButton('Sembrar Albahaca'));
    expect(dayField()).toBeInTheDocument();
    await page.user.click(namedButton('Cambiar planta'));

    await markUnplaced(page, BED_NAMES.ground, 1);

    expect(screen.queryByLabelText(DAY_LABEL)).not.toBeInTheDocument();
  });

  it('asks where the plant comes from, with the other origin chosen and no planting day', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));

    const block = screen.getByRole('group', { name: 'Colocar Albahaca' });
    expect(within(block).getByLabelText(DAY_LABEL)).toBeInTheDocument();
    expect(block).toContainElement(originQuestion());
    expect(within(block).getAllByRole('radio')).toEqual(
      Object.values(ORIGIN_NAMES).map(originOption)
    );
    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
    expect(
      within(block).queryByLabelText('Día en que se plantó')
    ).not.toBeInTheDocument();
  });
});
