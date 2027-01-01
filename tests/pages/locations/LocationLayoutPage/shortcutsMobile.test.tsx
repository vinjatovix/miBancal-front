import { readFileSync } from 'node:fs';

import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { updateLocationLayout } from '../../../../src/services/locations.service';
import { emulateMobile, ORIENTATIONS } from '../../../test-utils/emulateMobile';
import {
  groundBed,
  moveTo,
  namedButton,
  openInteractionPage,
  openMoreMenu,
  press,
  release,
  restoreLayoutPage,
  showCatalog,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { pressKey, strokeLine } from '../../../test-utils/layoutOutcome';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';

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

const RELEASE_PLANT = 'Cancelar siembra';

beforeEach(() => {
  stubLayoutPage();
  emulateMobile(ORIENTATIONS.landscape);
});

afterEach(() => {
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

async function chooseBasil() {
  const { user } = await openInteractionPage();
  await showCatalog(user);
  await user.click(namedButton('Sembrar Albahaca'));
  return user;
}

describe('LocationLayoutPage - keyboard on a mobile', () => {
  it('cancels a stroke before releasing the plant', async () => {
    await chooseBasil();
    press({ x: 20, y: 100 });
    moveTo({ x: 20, y: 190 });
    expect(strokeLine()).not.toBeNull();

    pressKey('Escape');
    expect(strokeLine()).toBeNull();
    expect(namedButton(RELEASE_PLANT)).toBeInTheDocument();

    pressKey('Escape');
    expect(screen.queryByRole('button', { name: RELEASE_PLANT })).toBeNull();
  });

  it.each(Object.values(ORIENTATIONS))(
    'folds the %s catalog and keeps the plant on Escape in its search',
    async (orientation) => {
      emulateMobile(orientation);
      const user = await chooseBasil();
      await showCatalog(user);

      pressKey('Escape', {}, screen.getByRole('searchbox'));

      expect(screen.queryByRole('searchbox')).toBeNull();
      expect(namedButton(RELEASE_PLANT)).toBeInTheDocument();
    }
  );

  it.each<readonly [string, string, string]>([
    ['menuitem', 'Acercar', 'Plus'],
    ['menuitem', 'Alejar', '-'],
    ['menuitem', 'Ver todo', 'F 0'],
    ['menuitem', 'Capas', 'L'],
    ['menuitem', 'Pantalla completa', 'Shift+F'],
    ['menuitem', 'Exportar a PDF', 'X'],
    ['button', 'Añadir', 'A'],
    ['menuitemcheckbox', 'Ajustar a la rejilla', 'G'],
    ['menuitemcheckbox', 'Alinear con los bancales vecinos', 'H']
  ])('announces the key of the %s «%s»', async (role, name, keys) => {
    const { user } = await openInteractionPage({ mode: MODE_NAMES.position });
    await openMoreMenu(user);

    expect(screen.getByRole(role, { name })).toHaveAttribute(
      'aria-keyshortcuts',
      keys
    );
  });

  it('opens the layers with their key', async () => {
    await openInteractionPage();

    pressKey('l');

    expect(
      screen.getByRole('dialog', { name: 'Capas visibles' })
    ).toBeVisible();
  });

  it('hides every key with a touch pointer', () => {
    const styles = readFileSync(
      'src/components/beds/layout/shortcuts/shortcutKey.css',
      'utf8'
    );
    const [, touchStyles = ''] = styles.split(
      '@media (pointer: coarse), (pointer: none)'
    );

    expect(touchStyles).toMatch(/\.shortcut-key \{\s*display: none;/);
  });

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
