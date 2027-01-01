import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POINTER_KINDS } from '../../../../src/components/beds/layout/utils/pointerThreshold';
import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import { buildInteractionGarden } from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  groundBed,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  selectPepper,
  showCatalog,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { mousePointer } from '../../../test-utils/layoutCursorPreviewPage';
import { pressKey, strokeLine } from '../../../test-utils/layoutOutcome';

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

beforeEach(stubLayoutPage);

afterEach(() => {
  vi.useRealTimers();
  restoreLayoutPage();
});

const PRESSED = 'aria-pressed';
const PLACING_BASIL = 'Colocar Albahaca';
const POSITION = { mode: MODE_NAMES.position };
const WITH_TRAY = {
  ...POSITION,
  layout: buildInteractionGarden({
    greenhouses: [buildGreenhouseSummary({ name: 'Norte', position: null })]
  })
};
const TRAY_MENU = 'Acciones de Norte';
const BED_MENU = 'Acciones del bancal Suelo';

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

function placingBasil(): HTMLElement | null {
  return screen.queryByRole('group', { name: PLACING_BASIL });
}

function basilCard(): HTMLElement {
  return namedButton('Sembrar Albahaca');
}

async function chooseBasil(user: User): Promise<void> {
  await showCatalog(user);
  await user.click(basilCard());
}

function expectSelectTool(): void {
  expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
}

function startStroke(): void {
  press({ x: 20, y: 100 });
  moveTo({ x: 20, y: 190 });
}

function holdEscape(target?: Element): void {
  pressKey('Escape', {}, target);
  pressKey('Escape', { repeat: true }, target);
  pressKey('Escape', { repeat: true }, target);
}

function expectFullscreen(isActive: boolean): void {
  const name = isActive ? 'Salir de pantalla completa' : 'Pantalla completa';
  expect(namedButton(name)).toBeInTheDocument();
}

describe('LocationLayoutPage - Escape on the plan', () => {
  it('cancels the stroke and then releases the plant', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);
    startStroke();
    expect(strokeLine()).not.toBeNull();

    pressKey('Escape');
    expect(strokeLine()).toBeNull();
    expect(placingBasil()).toBeInTheDocument();

    pressKey('Escape');
    expect(placingBasil()).not.toBeInTheDocument();
    expect(basilCard()).toHaveAttribute(PRESSED, 'false');
    expectSelectTool();
    release({ x: 20, y: 190 });
    expect(savePlantingButton()).toBeDisabled();
  });

  it('takes a single step while Escape is held down', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);
    startStroke();

    holdEscape();

    expect(strokeLine()).toBeNull();
    expect(placingBasil()).toBeInTheDocument();
  });

  it.each([
    ['the select tool', TOOL_NAMES.select],
    ['the brush', TOOL_NAMES.brush]
  ])('clears the selection with %s', async (_name, tool) => {
    const { user } = await openInteractionPage();
    await selectPepper(user);
    await user.click(namedButton(tool));
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');

    pressKey('Escape');

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expectSelectTool();
  });

  it('returns a dragged bed to its position', async () => {
    await openInteractionPage(POSITION);
    const before = groundBed().innerHTML;
    press({ x: 60, y: 60 }, groundBed());
    moveTo({ x: 60, y: 400 }, groundBed());
    expect(groundBed().innerHTML).not.toBe(before);

    pressKey('Escape');
    moveTo({ x: 60, y: 500 }, groundBed());

    expect(groundBed().innerHTML).toBe(before);
    expect(namedButton('Deshacer')).toBeDisabled();
  });

  it('drops the pending long press on a bed', async () => {
    await openInteractionPage(POSITION);
    const before = groundBed().innerHTML;
    vi.useFakeTimers();
    const touch = (clientY: number) =>
      mousePointer({
        pointerType: POINTER_KINDS.touch,
        clientX: 60,
        clientY,
        buttons: 1
      });
    const longPressAndMove = () => {
      act(() => vi.runAllTimers());
      fireEvent.pointerMove(groundBed(), touch(400));
    };

    fireEvent.pointerDown(groundBed(), touch(60));
    pressKey('Escape');
    longPressAndMove();
    expect(groundBed().innerHTML).toBe(before);

    fireEvent.pointerUp(groundBed(), touch(400));
    fireEvent.pointerDown(groundBed(), touch(60));
    longPressAndMove();
    expect(groundBed().innerHTML).not.toBe(before);
  });

  it.each([
    ['the title', () => screen.getByRole('heading', { name: PLACING_BASIL })],
    ['the button to change it', () => namedButton('Cambiar planta')]
  ])(
    'releases the plant from %s and goes to the search',
    async (_name, from) => {
      const { user } = await openInteractionPage();
      await chooseBasil(user);
      from().focus();

      await user.keyboard('{Escape}');

      expect(placingBasil()).not.toBeInTheDocument();
      expectSelectTool();
      expect(screen.getByRole('searchbox')).toHaveFocus();
    }
  );

  it('changes nothing from the catalog search without a plant', async () => {
    await openInteractionPage();
    const search = screen.getByRole('searchbox');
    search.focus();

    pressKey('Escape', {}, search);

    expect(search).toHaveFocus();
    expectSelectTool();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('keeps the selection while the planting is being saved', async () => {
    vi.mocked(batchPlacePlantInstances).mockReturnValue(
      new Promise(() => undefined)
    );
    const { user } = await openInteractionPage();
    await chooseBasil(user);
    tapAt({ x: 90, y: 220 });
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(pepperCrop());
    await user.click(savePlantingButton());
    await waitFor(() =>
      expect(batchPlacePlantInstances).toHaveBeenCalledOnce()
    );

    pressKey('Escape');

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');
  });
});

describe('LocationLayoutPage - Escape on an open surface', () => {
  it.each([
    ['help', 'Atajos de teclado', 'dialog'],
    ['layers menu', 'Capas', 'dialog'],
    ['bed menu', BED_MENU, 'menu']
  ])('closes only the %s', async (_name, trigger, role) => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton(trigger));
    expect(screen.getByRole(role)).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole(role)).toBeNull();
    expect(namedButton(trigger)).toHaveFocus();
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
  });

  it.each([
    ['layers menu', 'Capas', 'dialog'],
    ['bed menu', BED_MENU, 'menu'],
    ['tray menu', TRAY_MENU, 'menu'],
    ['add menu', 'Añadir', 'menu']
  ])(
    'closes only the %s in fullscreen while Escape is held down',
    async (_name, trigger, role) => {
      const { user } = await openInteractionPage(WITH_TRAY);
      await user.click(namedButton('Pantalla completa'));
      await user.click(namedButton(trigger));
      expect(screen.getByRole(role)).toBeInTheDocument();

      holdEscape();

      expect(screen.queryByRole(role)).toBeNull();
      expectFullscreen(true);
      expect(groundBed()).toHaveAttribute(PRESSED, 'true');
    }
  );

  it('does nothing on the plan after closing the help while Escape is held down', async () => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton('Atajos de teclado'));

    holdEscape();

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
  });

  it('leaves only fullscreen while Escape is held down', async () => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton('Pantalla completa'));

    holdEscape();

    expectFullscreen(false);
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
  });

  it('closes the bed menu before leaving fullscreen', async () => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton('Pantalla completa'));
    await user.click(namedButton(BED_MENU));

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expectFullscreen(true);

    await user.keyboard('{Escape}');
    expectFullscreen(false);
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
  });

  it('closes the layers menu before leaving a later fullscreen', async () => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton('Capas'));
    namedButton('Pantalla completa').focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expectFullscreen(true);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(namedButton('Capas')).toHaveFocus();
    expectFullscreen(true);

    await user.keyboard('{Escape}');
    expectFullscreen(false);
  });

  it('closes a dialog opened over the layers menu first', async () => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton('Capas'));
    namedButton('Atajos de teclado').focus();
    await user.keyboard('{Enter}');
    expect(screen.getAllByRole('dialog')).toHaveLength(2);

    await user.keyboard('{Escape}');

    expect(screen.getByRole('dialog')).toHaveAccessibleName('Capas visibles');
  });

  it('closes a dialog and fullscreen with the same key press', async () => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton('Pantalla completa'));
    await user.click(namedButton('Atajos de teclado'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expectFullscreen(false);
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
  });

  it('cancels a stroke before leaving fullscreen', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);
    await user.click(namedButton('Pantalla completa'));
    startStroke();
    expect(strokeLine()).not.toBeNull();

    pressKey('Escape');
    expect(strokeLine()).toBeNull();
    expect(placingBasil()).toBeInTheDocument();
    expectFullscreen(true);

    pressKey('Escape');
    expectFullscreen(false);
    expect(placingBasil()).toBeInTheDocument();
  });
});
