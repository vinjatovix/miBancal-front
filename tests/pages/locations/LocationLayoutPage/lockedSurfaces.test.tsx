import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  updateLocation,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import {
  batchPlacePlantInstances,
  getAllPlantInstancesByBeds
} from '../../../../src/services/plantInstances.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { createDeferred } from '../../../test-utils/createDeferred';
import {
  openGardenWithCrops,
  SAVED_CROPS,
  SAVED_SEEDS
} from '../../../test-utils/cropDetailsPage';
import { emulateMobile, ORIENTATIONS } from '../../../test-utils/emulateMobile';
import {
  chooseInMoreMenu,
  finishPlacing,
  groundBed,
  isInactive,
  MORE_MENU,
  moveTo,
  namedButton,
  openInteractionPage,
  press,
  release,
  restoreLayoutPage,
  restSowingTool,
  showCatalog,
  startPlacing,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  dragGroundBed,
  EMPTY_FLOOR,
  greenhouse,
  POSITION_GARDEN,
  sowBasil
} from '../../../test-utils/planChangeWays';
import { planSnapshot } from '../../../test-utils/planSnapshot';
import { planTransform } from '../../../test-utils/planTransform';
import { freezeToday, SEEDS_LABEL } from '../../../test-utils/sowingDayPage';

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

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];
type SaveRequest = (...args: never[]) => Promise<unknown>;

interface Situation {
  readonly name: string;
  readonly request: SaveRequest;
  readonly open: () => Promise<User>;
}

const CONTROLS = 'button, input, select, textarea';
const NOTICES = '[role="dialog"], [role="alertdialog"], .toast-item';
const BED_MENU = 'Acciones del bancal Suelo';
const SEEDBED_POINT = { x: 270, y: 80 };
const ACTION_KEYS = ['e', 'd', 't', 'h', 'r', 'Delete'];
const FREE_CONTROLS = new RegExp(
  `^(${[
    'Plano',
    'Qué significa cada icono',
    'Clima',
    'Plagas y enfermedades.*',
    'Exportar a PDF',
    'Atajos de teclado',
    MORE_MENU,
    'Acercar',
    'Alejar',
    'Centrar y restablecer el zoom',
    'Capas',
    'Pantalla completa',
    'Buscar planta',
    'Todo el catálogo',
    'Mis favoritas',
    'Catálogo botánico',
    'Catálogo',
    String.raw`Sin sitio \d+`,
    'Cerrar notificación'
  ].join('|')})$`
);

async function openSowing(
  crops: Parameters<typeof openGardenWithCrops>[0] = SAVED_CROPS
): Promise<User> {
  const { user } = await openGardenWithCrops(crops);
  await sowBasil(user);
  return user;
}

async function openPositioning(): Promise<User> {
  vi.mocked(getAllPlantInstancesByBeds).mockResolvedValue({ data: [] });
  const { user } = await openInteractionPage({
    mode: MODE_NAMES.position,
    layout: POSITION_GARDEN
  });
  dragGroundBed();
  return user;
}

const SITUATIONS: readonly Situation[] = [
  {
    name: 'sowing with the brush',
    request: batchPlacePlantInstances,
    open: () => openSowing()
  },
  {
    name: 'sowing with a crop selected',
    request: batchPlacePlantInstances,
    open: async () => {
      const user = await openSowing();
      await finishPlacing(user);
      await restSowingTool(user);
      await user.click(namedButton(/^Pimiento/));
      return user;
    }
  },
  {
    name: 'sowing with a hole selected',
    request: batchPlacePlantInstances,
    open: async () => {
      const user = await openSowing(SAVED_SEEDS);
      await finishPlacing(user);
      await restSowingTool(user);
      await user.click(namedButton(/^Golpe de/));
      return user;
    }
  },
  {
    name: 'sowing holes of several seeds',
    request: batchPlacePlantInstances,
    open: async () => {
      const { user } = await openGardenWithCrops(SAVED_SEEDS, {
        bedId: GARDEN_IDS.seedbed
      });
      await showCatalog(user);
      await user.click(namedButton('Sembrar Albahaca'));
      await waitFor(() =>
        expect(screen.getByLabelText(SEEDS_LABEL)).toBeEnabled()
      );
      await startPlacing(user);
      tapAt(SEEDBED_POINT);
      return user;
    }
  },
  {
    name: 'positioning a bed',
    request: updateLocationLayout,
    open: openPositioning
  },
  {
    name: 'positioning a greenhouse',
    request: updateLocationLayout,
    open: async () => {
      const user = await openPositioning();
      greenhouse().focus();
      await user.keyboard('{Enter}');
      return user;
    }
  }
];

type Look = (user: User) => Promise<void>;

interface ViewControls {
  readonly zoomIn: Look;
  readonly fit: Look;
  readonly openLayers: Look;
  readonly enterFullscreen: Look;
  readonly leaveFullscreen: Look;
}

const inDock =
  (name: string): Look =>
  (user) =>
    user.click(namedButton(name));

const inMenu =
  (name: string): Look =>
  (user) =>
    chooseInMoreMenu(user, name);

const DOCK: ViewControls = {
  zoomIn: inDock('Acercar'),
  fit: inDock('Centrar y restablecer el zoom'),
  openLayers: inDock('Capas'),
  enterFullscreen: inDock('Pantalla completa'),
  leaveFullscreen: inDock('Salir de pantalla completa')
};

const MENU: ViewControls = {
  zoomIn: async (user) => {
    await chooseInMoreMenu(user, 'Acercar');
    await user.keyboard('{Escape}');
  },
  fit: inMenu('Ver todo'),
  openLayers: inMenu('Capas'),
  enterFullscreen: inMenu('Pantalla completa'),
  leaveFullscreen: inMenu('Salir de pantalla completa')
};

const SCREENS = [
  { screenName: 'desktop', stubScreen: () => undefined, look: DOCK },
  { screenName: 'mobile', stubScreen: () => emulateMobile(), look: MENU },
  {
    screenName: 'landscape mobile',
    stubScreen: () => emulateMobile(ORIENTATIONS.landscape),
    look: MENU
  }
];

function textWithoutKeys(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  copy.querySelectorAll('kbd').forEach((key) => key.remove());
  return copy.textContent;
}

function nameOf(control: Element): string {
  const label = control.getAttribute('aria-label');
  if (label) return label;
  const { labels } = control as HTMLInputElement;
  return textWithoutKeys(labels?.[0] ?? control);
}

function lockedControls(): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(CONTROLS)].filter(
    (control) => !FREE_CONTROLS.test(nameOf(control))
  );
}

function isLocked(control: HTMLElement): boolean {
  return isInactive(control) || control.matches('[readonly]');
}

function visibleNotices(): number {
  return document.querySelectorAll(NOTICES).length;
}

function savePositionButton(): HTMLElement {
  return namedButton('Guardar cambios');
}

function checkedOptions(): readonly string[] {
  return [
    ...document.querySelectorAll<HTMLElement>(
      'input:checked:not([role="switch"])'
    )
  ].map(nameOf);
}

function pressedPatterns(): readonly string[] {
  return ['Individual', 'Marco'].filter(
    (name) =>
      screen.queryByRole('button', { name })?.getAttribute('aria-pressed') ===
      'true'
  );
}

async function startSaving(request: SaveRequest): Promise<() => Promise<void>> {
  const response = createDeferred<never>();
  vi.mocked(request).mockReturnValue(response.promise);
  pressKey('s', { ctrlKey: true });
  await waitFor(() => expect(request).toHaveBeenCalledOnce());
  return async () => {
    await act(async () => response.reject(new TypeError('Failed to fetch')));
    await screen.findByRole('alert');
  };
}

describe.each(SCREENS)(
  'LocationLayoutPage - controls while the plan is saved on $screenName',
  ({ stubScreen, look }) => {
    beforeEach(() => {
      stubLayoutPage();
      freezeToday();
      stubScreen();
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      restoreLayoutPage();
    });

    it.each(SITUATIONS)(
      'shows as inactive every control that changes the plan when $name',
      async ({ open, request }) => {
        await open();
        await startSaving(request);

        const active = lockedControls().filter((control) => !isLocked(control));

        expect(active.map(nameOf)).toEqual([]);
      }
    );

    it.each(SITUATIONS)(
      'changes nothing and opens nothing when its controls are pressed when $name',
      async ({ open, request }) => {
        await open();
        const before = planSnapshot();
        const patterns = pressedPatterns();
        const failSave = await startSaving(request);
        const notices = visibleNotices();
        const options = checkedOptions();

        for (const control of lockedControls()) fireEvent.click(control);
        for (const key of ACTION_KEYS) pressKey(key);

        expect(visibleNotices()).toBe(notices);
        expect(checkedOptions()).toEqual(options);
        expect(planSnapshot()).toEqual(before);
        await failSave();
        expect(planSnapshot()).toEqual(before);
        expect(pressedPatterns()).toEqual(patterns);
      }
    );

    it.each(SITUATIONS)(
      'keeps the view and the tabs working when $name',
      async ({ open, request }) => {
        const user = await open();
        await finishPlacing(user);
        await startSaving(request);
        const transform = planTransform();

        await look.zoomIn(user);
        expect(planTransform()).not.toBe(transform);
        await look.fit(user);
        await look.openLayers(user);
        await user.click(
          screen.getByRole('switch', { name: 'Nombres de bancales' })
        );
        await user.keyboard('{Escape}');
        await look.enterFullscreen(user);
        await look.leaveFullscreen(user);
        await user.click(screen.getByRole('tab', { name: 'Clima' }));

        expect(screen.getByRole('tab', { name: 'Clima' })).toHaveAttribute(
          'aria-selected',
          'true'
        );
      }
    );
  }
);

describe.each([
  {
    mode: 'sowing',
    open: () => openSowing(),
    request: batchPlacePlantInstances
  },
  { mode: 'positioning', open: openPositioning, request: updateLocationLayout }
])(
  'LocationLayoutPage - looking around while $mode is saved',
  ({ open, request }) => {
    beforeEach(stubLayoutPage);
    afterEach(restoreLayoutPage);

    it('moves the view when a bed is dragged', async () => {
      await open();
      await startSaving(request);
      const plan = planSnapshot();
      const transform = planTransform();

      press({ x: 20, y: 250 }, groundBed());
      moveTo({ x: 120, y: 300 }, groundBed());
      release({ x: 120, y: 300 }, groundBed());

      expect(planTransform()).not.toBe(transform);
      expect(planSnapshot()).toEqual(plan);
    });
  }
);

describe('LocationLayoutPage - column while the plan is saved', () => {
  beforeEach(stubLayoutPage);
  afterEach(restoreLayoutPage);

  it('keeps the plant when the button to change it is pressed', async () => {
    const user = await openSowing();
    await startSaving(batchPlacePlantInstances);
    const change = namedButton('Cambiar planta');
    expect(change).toHaveAttribute('aria-disabled', 'true');

    await user.click(change);

    expect(
      screen.getByRole('group', { name: 'Colocar Albahaca' })
    ).toBeVisible();
    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });
});

describe('LocationLayoutPage - saving at a bad moment', () => {
  beforeEach(stubLayoutPage);
  afterEach(restoreLayoutPage);

  it('shows the save button as inactive until the bed is released', async () => {
    await openPositioning();

    press({ x: 60, y: 460 }, groundBed());
    moveTo({ x: 60, y: 500 }, groundBed());
    expect(savePositionButton()).toHaveAttribute('aria-disabled', 'true');
    release({ x: 60, y: 500 }, groundBed());

    expect(savePositionButton()).not.toHaveAttribute('aria-disabled');
  });

  it('shows the save button as inactive while the north is saved', async () => {
    vi.mocked(updateLocation).mockReturnValue(new Promise(() => undefined));
    const user = await openPositioning();
    tapAt(EMPTY_FLOOR);
    pressKey('ArrowUp', {}, screen.getByRole('spinbutton'));

    await user.click(namedButton('Guardar'));

    await waitFor(() =>
      expect(savePositionButton()).toHaveAttribute('aria-disabled', 'true')
    );
  });
});

describe('LocationLayoutPage - menus open when the save starts', () => {
  beforeEach(stubLayoutPage);
  afterEach(restoreLayoutPage);

  it('closes the actions of the bed and returns the focus to their button', async () => {
    const user = await openPositioning();
    await user.click(namedButton(BED_MENU));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    await startSaving(updateLocationLayout);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(namedButton(BED_MENU)).toHaveFocus();
    expect(namedButton(BED_MENU)).toHaveAttribute('aria-disabled', 'true');
  });

  it('leaves the layers open when the save ends', async () => {
    const user = await openPositioning();
    const failSave = await startSaving(updateLocationLayout);
    await user.click(namedButton('Capas'));

    await failSave();

    expect(namedButton('Capas')).toHaveAttribute('aria-expanded', 'true');
  });
});
