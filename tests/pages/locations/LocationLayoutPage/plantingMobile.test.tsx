import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  openGardenWithCrops,
  queryDetailsCard,
  selectCrops,
  stubTouchScreen,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  showCatalog,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';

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

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

async function chooseBasil(user: User): Promise<void> {
  await showCatalog(user);
  await user.click(namedButton('Sembrar Albahaca'));
}

function topStack(): HTMLElement {
  const stack = document.querySelector<HTMLElement>(
    '.location-layout-page__top-stack'
  );
  if (!stack) throw new Error('The top stack is missing');
  return stack;
}

function listInTopStack(): HTMLElement | null {
  return within(topStack()).queryByRole('region', {
    name: 'Cultivos sin sitio'
  });
}

function columnTabs(): readonly HTMLElement[] {
  return screen.queryAllByRole('tab', { name: /^(Catálogo|Sin sitio)/ });
}

beforeEach(() => {
  stubLayoutPage();
  stubTouchScreen();
});

afterEach(restoreLayoutPage);

describe('LocationLayoutPage - planting on a touch screen', () => {
  it('keeps the unplaced crops over the plan, without tabs', async () => {
    const { user } = await openInteractionPage();
    expect(columnTabs()).toEqual([]);
    expect(listInTopStack()).toBeVisible();

    await chooseBasil(user);

    expect(columnTabs()).toEqual([]);
    expect(listInTopStack()).toBeVisible();
  });

  it('closes the catalog and names the plant to place', async () => {
    const { user } = await openInteractionPage();

    await chooseBasil(user);

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.getByText('Colocar Albahaca')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Cambiar planta' })
    ).not.toBeInTheDocument();
  });

  it('shows the bar with the count of a selected crop, not its data', async () => {
    const page = await openGardenWithCrops();

    await selectCrops(page, TOMATO_NAME);

    expect(namedButton(/^1 cultivo/)).toBeVisible();
    expect(queryDetailsCard()).not.toBeInTheDocument();
  });
});
