import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  chooseBrush,
  dropPlantAt,
  endCatalogDrag,
  namedButton,
  restoreLayoutPage,
  startCatalogDrag,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  DAY_LABEL,
  freezeToday,
  openEmptyGarden,
  savedSowingDays,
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
  it('takes today with the select tool, even if another day was chosen before', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay(SOWING_DAYS.threeWeeksAgo);
    await user.click(namedButton(TOOL_NAMES.select));
    expect(screen.queryByLabelText(DAY_LABEL)).not.toBeInTheDocument();

    dropPepper();
    await user.click(namedButton(/^Limpiar/));

    expect(await savedSowingDays(user)).toEqual([SOWING_DAYS.today]);
  });
});

describe('LocationLayoutPage - place of the sowing day with a coarse pointer', () => {
  it('shows neither patterns nor a day until a plant is chosen', async () => {
    emulateCoarsePointer();
    const user = await openEmptyGarden();
    await chooseBrush(user);

    expect(
      screen.queryByRole('toolbar', { name: 'Brochas de siembra' })
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText(DAY_LABEL)).not.toBeInTheDocument();
  });
});
