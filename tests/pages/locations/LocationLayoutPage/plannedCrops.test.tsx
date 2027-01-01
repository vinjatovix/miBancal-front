import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildGroundBed,
  buildInteractionGarden,
  buildSeedbed,
  HOLE_SEEDS,
  PEPPER
} from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  namedButton,
  openInteractionPage,
  pepperCrop,
  restoreLayoutPage,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import {
  freezeToday,
  openEmptyGarden,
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

const IN_MARCH = '2027-03-03';
const FREE_POINT = { x: 20, y: 40 };
const PLANNED_CLASS = 'planned-crop-node';

async function openGardenEntering({
  pepperDay = SOWING_DAYS.yesterday,
  seedDays = [SOWING_DAYS.yesterday]
}: {
  readonly pepperDay?: string;
  readonly seedDays?: readonly string[];
}) {
  return openInteractionPage({
    mode: MODE_NAMES.read,
    layout: buildInteractionGarden({
      placedBeds: [
        buildGroundBed([{ ...PEPPER, enteredAt: pepperDay }]),
        buildSeedbed(
          seedDays.map((enteredAt, index) => ({
            ...HOLE_SEEDS[index],
            enteredAt
          }))
        )
      ]
    })
  });
}

function relationsDialog(): HTMLElement {
  return screen.getByRole('dialog', { name: /^Asociaciones de / });
}

describe('Planned crops in the plan', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('opens the dialog of a planned crop with its day', async () => {
    const { user } = await openGardenEntering({ pepperDay: IN_MARCH });

    await user.click(pepperCrop());

    expect(
      within(relationsDialog()).getByText('Prevista para el 3 de marzo de 2027')
    ).toBeInTheDocument();
  });

  it('opens the dialog of a crop already in its bed without a planned day', async () => {
    const { user } = await openGardenEntering({});

    await user.click(pepperCrop());

    expect(
      within(relationsDialog()).queryByText(/^Prevista para/)
    ).not.toBeInTheDocument();
  });

  it('opens the dialog of a planned hole with its closest day', async () => {
    const { user } = await openGardenEntering({
      seedDays: ['2027-04-10', IN_MARCH]
    });

    await user.click(namedButton(/^Golpe de 2 semillas/));

    expect(
      within(relationsDialog()).getByText('Prevista para el 3 de marzo de 2027')
    ).toBeInTheDocument();
  });

  it('opens the dialog of a hole with a seed already sown without a planned day', async () => {
    const { user } = await openGardenEntering({
      seedDays: [IN_MARCH, SOWING_DAYS.yesterday]
    });

    await user.click(namedButton(/^Golpe de 2 semillas/));

    expect(
      within(relationsDialog()).queryByText(/^Prevista para/)
    ).not.toBeInTheDocument();
  });

  it('draws a crop placed for tomorrow as planned before saving', async () => {
    const user = await openEmptyGarden();
    await user.click(namedButton('Sembrar Albahaca'));
    setDay('2026-12-26');

    tapAt(FREE_POINT);

    expect(
      await screen.findByRole('button', {
        name: /^Albahaca.*Prevista para el 26 de diciembre$/
      })
    ).toHaveClass(PLANNED_CLASS);
  });
});
