import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import {
  dropPlantAt,
  endCatalogDrag,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  startCatalogDrag,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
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

const DROP_POINT = { x: 20, y: 40 };
const FINE_POINTER = '(pointer: fine)';

const desktopMatchMedia = window.matchMedia;

function emulateCoarsePointer(): void {
  const matchMedia = window.matchMedia;
  window.matchMedia = (query) => ({
    ...matchMedia(query),
    matches: query !== FINE_POINTER && matchMedia(query).matches
  });
}

function dropPepper(): void {
  startCatalogDrag('Pimiento', 'plant-3');
  dropPlantAt(DROP_POINT, 'plant-3');
  endCatalogDrag('Pimiento');
}

beforeEach(() => {
  stubLayoutPage();
  freezeToday();
});

afterEach(() => {
  vi.useRealTimers();
  restoreLayoutPage();
  window.matchMedia = desktopMatchMedia;
});

describe('LocationLayoutPage - sowing day of a dragged plant', () => {
  it('takes the day of the field while it is shown', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay(SOWING_DAYS.threeWeeksAgo);

    startCatalogDrag('Pimiento', 'plant-3');
    expect(dayField()).toHaveValue(SOWING_DAYS.threeWeeksAgo);
    dropPlantAt(DROP_POINT, 'plant-3');
    endCatalogDrag('Pimiento');

    expect(await savedSowingDays(user)).toEqual([SOWING_DAYS.threeWeeksAgo]);
  });

  it('takes today with the select tool, even if another day was chosen before', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay(SOWING_DAYS.threeWeeksAgo);
    await user.click(namedButton(TOOL_NAMES.select));
    expect(screen.queryByLabelText(DAY_LABEL)).not.toBeInTheDocument();

    dropPepper();

    expect(await savedSowingDays(user)).toEqual([SOWING_DAYS.today]);
  });

  it('places nothing with an empty field and asks for a day', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay('');

    dropPepper();

    const toasts = within(
      screen.getByRole('region', { name: 'Notificaciones del sistema' })
    );
    expect(await toasts.findByText(DAY_REQUIRED)).toBeInTheDocument();
    expect(savePlantingButton()).toBeDisabled();
  });
});

describe('LocationLayoutPage - place of the sowing day with a coarse pointer', () => {
  it('goes in the row of the brush patterns on a bed in the ground', async () => {
    emulateCoarsePointer();
    const user = await openEmptyGarden();

    await user.click(namedButton('Sembrar Albahaca'));

    const patterns = screen.getByRole('toolbar', {
      name: 'Brochas de siembra'
    });
    expect(within(patterns).getByLabelText(DAY_LABEL)).toBe(dayField());
    expect(screen.queryByRole('group', { name: /^Sembrando/ })).toBeNull();
  });

  it('shows the patterns without a day until a plant is chosen', async () => {
    emulateCoarsePointer();
    await openEmptyGarden();

    expect(
      screen.getByRole('toolbar', { name: 'Brochas de siembra' })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(DAY_LABEL)).not.toBeInTheDocument();
  });

  it('goes next to the seeds per hole on a seedbed', async () => {
    emulateCoarsePointer();
    const user = await openEmptyGarden(GARDEN_IDS.seedbed);

    await user.click(namedButton('Sembrar Albahaca'));

    await waitFor(() =>
      expect(screen.getByLabelText(SEEDS_LABEL)).toBeEnabled()
    );
    const holeBar = dayField().closest<HTMLElement>('.sowing-hole-bar');
    if (!holeBar) throw new Error('The day is outside the bar of the hole');
    expect(within(holeBar).getByLabelText(SEEDS_LABEL)).toBeInTheDocument();
    expect(
      screen.queryByRole('toolbar', { name: 'Brochas de siembra' })
    ).not.toBeInTheDocument();
  });
});
