import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import { buildInteractionGarden } from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import {
  associationLine,
  groundBed,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  press,
  release,
  restoreLayoutPage,
  serveAssociation,
  stubLayoutPage,
  tapAt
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

beforeEach(stubLayoutPage);

afterEach(restoreLayoutPage);

beforeEach(serveAssociation);

const PRESSED = 'aria-pressed';
const GREENHOUSE = buildGreenhouseSummary({
  name: 'Norte',
  position: { x: 500, y: 0 }
});
const layout = buildInteractionGarden({ greenhouses: [GREENHOUSE] });
const BED_MENU = 'Acciones del bancal Suelo';
const GREENHOUSE_MENU = 'Acciones de Norte';
const EMPTY_FLOOR = { x: 900, y: 900 };

function greenhouseWall(): Element {
  const element = layoutCanvas().querySelector('.layout-greenhouse__wall-hit');
  if (!element) throw new Error('The greenhouse wall is not drawn');
  return element;
}

function greenhouseMenu(): HTMLElement | null {
  return screen.queryByRole('button', { name: GREENHOUSE_MENU });
}

function bedMenu(): HTMLElement | null {
  return screen.queryByRole('button', { name: BED_MENU });
}

function outline(element: HTMLElement): string {
  return element.innerHTML;
}

function saveLayoutButton(): HTMLElement {
  return namedButton('Guardar cambios');
}

function compassDial(): HTMLElement {
  const dial = screen.getByRole('spinbutton').parentElement;
  if (!dial) throw new Error('The compass has no dial');
  return dial;
}

function openReading(bedId: string | null = null) {
  return openInteractionPage({ layout, mode: MODE_NAMES.read, bedId });
}

function openPositioning(bedId?: string | null) {
  return openInteractionPage({ layout, mode: MODE_NAMES.position, bedId });
}

describe('LocationLayoutPage - pointer response while reading', () => {
  it('selects beds and inspects crops and lines at rest', async () => {
    const { user } = await openReading();
    tapAt({ x: 500, y: 0 }, greenhouseWall());
    expect(greenhouseMenu()).toBeNull();

    tapAt({ x: 100, y: 230 }, groundBed());
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');

    fireEvent.click(associationLine());
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(pepperCrop());
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('clears a selected bed from the empty floor', async () => {
    await openInteractionPage({ layout, mode: MODE_NAMES.read });
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
    expect(bedMenu()).toBeInTheDocument();

    tapAt(EMPTY_FLOOR);

    expect(groundBed()).toHaveAttribute(PRESSED, 'false');
    expect(bedMenu()).toBeNull();
  });
});

describe('LocationLayoutPage - pointer response while positioning', () => {
  it('selects and drags beds at rest', async () => {
    await openPositioning(null);
    expect(groundBed()).toHaveAttribute(PRESSED, 'false');
    expect(
      screen.queryByRole('button', { name: /^Asociación simbiótica/ })
    ).toBeNull();
    expect(screen.queryByRole('button', { name: /^Pimiento/ })).toBeNull();

    press({ x: 60, y: 60 }, groundBed());
    moveTo({ x: 60, y: 300 }, groundBed());
    release({ x: 60, y: 300 }, groundBed());

    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
    expect(saveLayoutButton()).toBeEnabled();
  });

  it('offers the menu and the compass of a selected bed', async () => {
    await openPositioning();
    expect(bedMenu()).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'ArrowUp' });

    expect(saveLayoutButton()).toBeEnabled();
  });

  it('offers the menu of a selected greenhouse', async () => {
    await openPositioning(null);

    tapAt({ x: 500, y: 0 }, greenhouseWall());

    expect(namedButton(GREENHOUSE_MENU)).toBeInTheDocument();
    expect(groundBed()).toHaveAttribute(PRESSED, 'false');
  });

  it.each([
    ['bed', groundBed, BED_MENU],
    ['greenhouse', greenhouseWall, GREENHOUSE_MENU]
  ])('only drags the pressed %s', async (_item, target, menuName) => {
    await openPositioning(null);
    const seedbed = outline(namedButton(/^Bancal Semillero,/));

    press({ x: 510, y: 10 }, target());
    moveTo({ x: 560, y: 400 }, target());

    expect(screen.queryByRole('button', { name: menuName })).toBeNull();
    expect(outline(namedButton(/^Bancal Semillero,/))).toBe(seedbed);
    expect(saveLayoutButton()).toBeEnabled();
    release({ x: 560, y: 400 }, target());
    expect(namedButton(menuName)).toBeInTheDocument();
  });

  it('only turns the bed while the compass is held', async () => {
    await openPositioning();
    const before = outline(groundBed());

    press({ x: 0, y: 0 }, compassDial());
    moveTo({ x: 40, y: 40 }, compassDial());
    const turned = outline(groundBed());
    release({ x: 40, y: 40 }, compassDial());
    moveTo({ x: 40, y: -40 }, compassDial());

    expect(turned).not.toBe(before);
    expect(outline(groundBed())).toBe(turned);
  });

  it('stops turning the bed when a mode change interrupts the compass', async () => {
    const { user } = await openPositioning();
    press({ x: 0, y: 0 }, compassDial());
    moveTo({ x: 40, y: 40 }, compassDial());
    const turned = outline(groundBed());

    await user.keyboard('1');
    await user.click(namedButton('Seguir editando'));
    moveTo({ x: 40, y: -40 }, compassDial());

    expect(outline(groundBed())).toBe(turned);
  });
});
