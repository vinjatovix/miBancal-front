import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { updateLocationLayout } from '../../../../src/services/locations.service';
import {
  groundBed,
  MODE_NAMES,
  moveTo,
  namedButton,
  openInteractionPage,
  press,
  release,
  restoreLayoutPage,
  showCatalog,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { pressKey, strokeLine } from '../../../test-utils/layoutOutcome';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return {
    ...mocks.buildLocationsServiceMock(),
    updateLocationLayout: vi.fn()
  };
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

const CATALOG = 'Catálogo botánico';
const RELEASE_PLANT = 'Cancelar siembra';

const ORIENTATIONS = {
  landscape: 'landscape',
  portrait: 'portrait'
} as const;

type Orientation = (typeof ORIENTATIONS)[keyof typeof ORIENTATIONS];

function emulateMobile(orientation: Orientation): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes(orientation),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  }));
}

beforeEach(() => {
  stubLayoutPage();
  emulateMobile(ORIENTATIONS.landscape);
});

afterEach(() => {
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

async function openCatalogWithBasil() {
  const { user } = await openInteractionPage();
  await showCatalog(user);
  await user.click(namedButton('Sembrar Albahaca'));
  await user.click(namedButton(CATALOG));
}

describe('LocationLayoutPage - keyboard on a mobile', () => {
  it('cancels a stroke before folding the landscape catalog', async () => {
    await openCatalogWithBasil();
    press({ x: 20, y: 100 });
    moveTo({ x: 20, y: 190 });
    expect(strokeLine()).not.toBeNull();

    pressKey('Escape');
    expect(strokeLine()).toBeNull();
    expect(screen.getByRole('searchbox')).toBeInTheDocument();

    pressKey('Escape');
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it.each(Object.values(ORIENTATIONS))(
    'folds the %s catalog and keeps the plant on Escape in its search',
    async (orientation) => {
      emulateMobile(orientation);
      await openCatalogWithBasil();

      pressKey('Escape', {}, screen.getByRole('searchbox'));

      expect(screen.queryByRole('searchbox')).toBeNull();
      expect(namedButton(RELEASE_PLANT)).toBeInTheDocument();
    }
  );

  it('does not rotate a bed while the plan is being saved', async () => {
    vi.mocked(updateLocationLayout).mockReturnValue(
      new Promise(() => undefined)
    );
    await openInteractionPage({ mode: MODE_NAMES.position });
    press({ x: 60, y: 60 }, groundBed());
    moveTo({ x: 60, y: 400 }, groundBed());
    release({ x: 60, y: 400 }, groundBed());
    pressKey('s', { ctrlKey: true });
    await waitFor(() => expect(updateLocationLayout).toHaveBeenCalledOnce());
    const before = groundBed().innerHTML;

    pressKey('r');

    expect(groundBed().innerHTML).toBe(before);
  });
});
