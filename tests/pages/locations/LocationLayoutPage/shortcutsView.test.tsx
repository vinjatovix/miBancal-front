import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { updateLocationLayout } from '../../../../src/services/locations.service';
import { MODE_NAMES, type ModeName } from '../../../fixtures/layoutModeNames';
import { buildInteractionGarden } from '../../../fixtures/locations/buildInteractionGarden';
import { buildUnplacedBed } from '../../../fixtures/locations/buildLocationLayout';
import {
  chooseBrush,
  goToMode,
  groundBed,
  moveTo,
  namedButton,
  openInteractionPage,
  press,
  release,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import { planTransform } from '../../../test-utils/planTransform';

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

beforeEach(stubLayoutPage);

afterEach(restoreLayoutPage);

const SNAPS = {
  grid: 'Ajustar a la rejilla',
  neighbors: 'Alinear con los bancales vecinos'
} as const;
const LAYERS = 'Capas visibles';
const PDF_DIALOG = 'Exportar ficha técnica a PDF';
const ADD_MENU = 'Añadir al plano';
const MORE_STEPS_THAN_THE_ZOOM_HAS = 40;
const POSITION = { mode: MODE_NAMES.position };

const isSnapOn = (name: string) =>
  screen.getByRole('switch', { name }).getAttribute('aria-checked');
const snapStates = () => Object.values(SNAPS).map(isSnapOn);
const dialog = (name: string) => screen.queryByRole('dialog', { name });
const addMenu = () => screen.queryByRole('menu', { name: ADD_MENU });

async function viewAfterButton(mode: ModeName, name: string): Promise<string> {
  const { user } = await openInteractionPage({ mode });
  await user.click(namedButton(name));
  const view = planTransform();
  cleanup();
  return view;
}

async function startSavingMovedBed(): Promise<void> {
  vi.mocked(updateLocationLayout).mockReturnValue(new Promise(() => undefined));
  press({ x: 60, y: 60 }, groundBed());
  moveTo({ x: 60, y: 400 }, groundBed());
  release({ x: 60, y: 400 }, groundBed());
  pressKey('s', { ctrlKey: true });
  await waitFor(() => expect(updateLocationLayout).toHaveBeenCalledOnce());
}

describe.each(Object.values(MODE_NAMES))(
  'LocationLayoutPage - moving the view with the keyboard in %s',
  (mode) => {
    it.each([
      ['+', 'Acercar'],
      ['-', 'Alejar']
    ])('does on %s the same as «%s»', async (key, name) => {
      const expected = await viewAfterButton(mode, name);
      await openInteractionPage({ mode });
      const initial = planTransform();

      pressKey(key);

      expect(planTransform()).not.toBe(initial);
      expect(planTransform()).toBe(expected);
    });

    it.each(['+', '-'])('leaves %s with Ctrl to the browser', async (key) => {
      await openInteractionPage({ mode });
      const initial = planTransform();

      expect(pressKey(key, { ctrlKey: true })).toBe(true);
      expect(pressKey(key, { metaKey: true })).toBe(true);

      expect(planTransform()).toBe(initial);
    });

    it('opens the full screen on Shift+F without fitting the view', async () => {
      await openInteractionPage({ mode });
      pressKey('+');
      const initial = planTransform();

      pressKey('F', { shiftKey: true });

      expect(namedButton('Salir de pantalla completa')).toBeInTheDocument();
      expect(planTransform()).toBe(initial);
    });

    it('opens and closes the layers on L', async () => {
      await openInteractionPage({ mode });

      pressKey('l');
      expect(dialog(LAYERS)).toBeInTheDocument();
      expect(
        screen.getByRole('switch', { name: 'Nombres de bancales' })
      ).toHaveFocus();

      pressKey('l', {}, document.activeElement!);
      expect(dialog(LAYERS)).toBeNull();
      expect(namedButton('Capas')).toHaveFocus();
    });

    it('opens the PDF dialog on X', async () => {
      await openInteractionPage({ mode });

      pressKey('x');

      expect(dialog(PDF_DIALOG)).toBeInTheDocument();
    });
  }
);

describe('LocationLayoutPage - view and panel keys', () => {
  it.each(['+', '-'])('changes nothing on %s at its limit', async (key) => {
    await openInteractionPage();
    for (let step = 0; step < MORE_STEPS_THAN_THE_ZOOM_HAS; step += 1) {
      pressKey(key);
    }
    const limit = planTransform();

    pressKey(key);

    expect(planTransform()).toBe(limit);
  });

  it('zooms with the focus on a bed', async () => {
    await openInteractionPage(POSITION);
    const initial = planTransform();

    pressKey('+', {}, groundBed());

    expect(planTransform()).not.toBe(initial);
  });

  it('opens nothing on X without placed beds', async () => {
    await openInteractionPage({
      ...POSITION,
      bedId: null,
      layout: buildInteractionGarden({
        placedBeds: [],
        unplacedBeds: [buildUnplacedBed()]
      })
    });
    expect(namedButton('Exportar a PDF')).toBeDisabled();

    pressKey('x');

    expect(dialog(PDF_DIALOG)).toBeNull();
  });

  it.each([MODE_NAMES.read, MODE_NAMES.position])(
    'opens «Añadir» on A in %s',
    async (mode) => {
      await openInteractionPage({ mode });

      pressKey('a');

      expect(addMenu()).toBeInTheDocument();
    }
  );

  it('opens nothing on A while sowing', async () => {
    await openInteractionPage();

    expect(pressKey('a')).toBe(true);

    expect(addMenu()).toBeNull();
  });

  it.each([
    ['g', SNAPS.grid, SNAPS.neighbors],
    ['h', SNAPS.neighbors, SNAPS.grid]
  ])('switches on %s only «%s»', async (key, name, other) => {
    await openInteractionPage(POSITION);
    const before = isSnapOn(name);
    const otherBefore = isSnapOn(other);

    pressKey(key);
    expect(isSnapOn(name)).not.toBe(before);
    expect(isSnapOn(other)).toBe(otherBefore);

    pressKey(key);
    expect(isSnapOn(name)).toBe(before);
  });

  it('chooses the single row on H with the brush and keeps the snaps', async () => {
    const { user } = await openInteractionPage(POSITION);
    const before = snapStates();
    await goToMode(user, MODE_NAMES.plants);
    await chooseBrush(user);

    pressKey('h');
    pressKey('g');

    expect(namedButton('Hilera simple')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await goToMode(user, MODE_NAMES.position);
    expect(snapStates()).toEqual(before);
  });

  it('only zooms while a bed is being dragged', async () => {
    await openInteractionPage(POSITION);
    const before = snapStates();
    press({ x: 60, y: 60 }, groundBed());
    moveTo({ x: 60, y: 120 }, groundBed());
    const initial = planTransform();

    ['g', 'h', 'l', 'x', 'a'].forEach((key) => pressKey(key));
    pressKey('F', { shiftKey: true });

    expect(snapStates()).toEqual(before);
    expect(dialog(LAYERS)).toBeNull();
    expect(dialog(PDF_DIALOG)).toBeNull();
    expect(addMenu()).toBeNull();
    expect(namedButton('Pantalla completa')).toBeInTheDocument();
    expect(planTransform()).toBe(initial);
    pressKey('+');
    expect(planTransform()).not.toBe(initial);
  });

  it('only looks at the plan while it is being saved', async () => {
    await openInteractionPage(POSITION);
    const before = snapStates();
    await startSavingMovedBed();
    const initial = planTransform();

    ['g', 'h', 'a'].forEach((key) => pressKey(key));
    expect(snapStates()).toEqual(before);
    expect(addMenu()).toBeNull();

    pressKey('+');
    const zoomed = planTransform();
    expect(zoomed).not.toBe(initial);
    pressKey('+', {}, groundBed());
    expect(planTransform()).not.toBe(zoomed);
  });

  it('leaves the letters and the sign to the catalog search', async () => {
    const { user } = await openInteractionPage();
    const initial = planTransform();
    const search = screen.getByRole('searchbox');

    await user.type(search, 'galaxia+');

    expect(search).toHaveValue('galaxia+');
    expect(document.querySelector('[aria-modal="true"]')).toBeNull();
    expect(addMenu()).toBeNull();
    expect(planTransform()).toBe(initial);
  });
});

describe('LocationLayoutPage - numbers of the plants in the layers', () => {
  const numbersSwitch = () =>
    screen.queryByRole('switch', { name: 'Números de las plantas' });
  const legend = () => screen.queryByRole('region', { name: /^Plantas de / });
  const plantNumbers = () =>
    document.querySelectorAll('.plant-number-node__number');

  it('hides and shows the numbers together with the legend', async () => {
    const { user } = await openInteractionPage({ mode: MODE_NAMES.read });
    const shown = plantNumbers().length;
    expect(shown).toBeGreaterThan(0);
    expect(legend()).toBeInTheDocument();
    await user.click(namedButton('Capas'));

    await user.click(screen.getByRole('switch', { name: /^Números/ }));

    expect(numbersSwitch()).toHaveAttribute('aria-checked', 'false');
    expect(plantNumbers()).toHaveLength(0);
    expect(legend()).not.toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: /^Números/ }));

    expect(plantNumbers()).toHaveLength(shown);
    expect(legend()).toBeInTheDocument();
  });

  it('offers the numbers only while the plants are shown', async () => {
    const { user } = await openInteractionPage({ mode: MODE_NAMES.read });
    await user.click(namedButton('Capas'));
    expect(numbersSwitch()).toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: 'Plantas sembradas' }));

    expect(numbersSwitch()).not.toBeInTheDocument();
  });
});
