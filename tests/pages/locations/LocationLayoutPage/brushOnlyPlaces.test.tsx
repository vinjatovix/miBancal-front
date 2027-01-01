import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POINTER_KINDS } from '../../../../src/components/beds/layout/utils/pointerThreshold';
import {
  buildInteractionGarden,
  GARDEN_IDS,
  UNPLACED_BASIL
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildUnplacedGarden } from '../../../fixtures/locations/buildUnplacedGarden';
import {
  hoverCanvas,
  layoutCanvas,
  mousePointer
} from '../../../test-utils/layoutCursorPreviewPage';
import {
  chooseBrush,
  groundBed,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  conflictPreview,
  drawStroke,
  freePreview,
  isStroking,
  markedCount,
  markUnplaced,
  openMarked,
  PARTIAL_STROKE,
  PATTERN_NAMES,
  PRESSED,
  undoButton,
  unplacedCount
} from '../../../test-utils/placeManyPage';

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

const HELD_MS = 1000;
const ON_PEPPER = { x: 100, y: 50 };
const FREE_SPOT = { x: 300, y: 50 };
const ON_HOLE = { x: 250, y: 50 };
const PEPPER_AT_HOME = /en 100, 50/;

type Page = Awaited<ReturnType<typeof openInteractionPage>>;

function hole(): HTMLElement {
  return namedButton('Golpe de 2 semillas');
}

function selectionFrame(): Element | null {
  return layoutCanvas().querySelector('.bed-selection-bounding-box');
}

function selectedCrops(): readonly Element[] {
  return [
    ...layoutCanvas().querySelectorAll(
      `.location-placement-layer__node[${PRESSED}="true"]`
    )
  ];
}

function dragWithMouse(): void {
  press(ON_PEPPER, pepperCrop());
  moveTo(FREE_SPOT, pepperCrop());
  release(FREE_SPOT, pepperCrop());
}

function dragWithHeldFinger(): void {
  vi.useFakeTimers();
  const at = ({ x, y }: typeof ON_PEPPER, buttons: number) =>
    mousePointer({
      pointerType: POINTER_KINDS.touch,
      clientX: x,
      clientY: y,
      buttons
    });
  fireEvent.pointerDown(pepperCrop(), at(ON_PEPPER, 1));
  act(() => vi.advanceTimersByTime(HELD_MS));
  fireEvent.pointerMove(pepperCrop(), at(FREE_SPOT, 1));
  fireEvent.pointerUp(pepperCrop(), at(FREE_SPOT, 0));
  act(() => vi.runOnlyPendingTimers());
  vi.useRealTimers();
}

async function openWithBrush(
  options?: Parameters<typeof openInteractionPage>[0]
): Promise<Page> {
  const page = await openInteractionPage(options);
  await chooseBrush(page.user);
  return page;
}

async function openWithNothingChosen(): Promise<Page> {
  return openWithBrush({ layout: buildUnplacedGarden() });
}

async function openWithCatalogPlant(): Promise<Page> {
  const page = await openInteractionPage({ layout: buildUnplacedGarden() });
  await showCatalog(page.user);
  await page.user.click(namedButton('Sembrar Albahaca'));
  return page;
}

const CHOICES = [
  ['marked crops', () => openMarked({ count: 2 })],
  ['a catalog plant', openWithCatalogPlant],
  ['nothing chosen', openWithNothingChosen]
] as const;

const DRAGS = [
  ['the mouse', dragWithMouse],
  ['a held finger', dragWithHeldFinger]
] as const;

describe('LocationLayoutPage - pressing a placed crop with the brush', () => {
  it.each(
    CHOICES.flatMap(([choice, open]) =>
      DRAGS.map(([pointer, drag]) => ({ choice, pointer, open, drag }))
    )
  )(
    'neither moves nor selects it with $pointer and $choice',
    async ({ open, drag }) => {
      await open();

      drag();
      fireEvent.click(pepperCrop());

      expect(pepperCrop()).toHaveAccessibleName(PEPPER_AT_HOME);
      expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    }
  );

  it('asks for a plant when there is nothing to place', async () => {
    await openWithNothingChosen();

    tapAt(ON_PEPPER, pepperCrop());

    expect(
      await screen.findByText('Elige primero una planta del catálogo')
    ).toBeInTheDocument();
    expect(screen.queryByText('Error en la solicitud')).not.toBeInTheDocument();
    expect(undoButton()).toBeDisabled();
  });

  it('does not ask for a plant when a crop is marked', async () => {
    await openMarked({ count: 1 });

    tapAt(FREE_SPOT);

    expect(unplacedCount()).toBe(5);
    expect(
      screen.queryByText('Elige primero una planta del catálogo')
    ).not.toBeInTheDocument();
  });

  it('only activates the bed of the pressed crop', async () => {
    await openWithBrush({
      layout: buildUnplacedGarden(),
      bedId: GARDEN_IDS.seedbed
    });
    expect(groundBed()).toHaveAttribute(PRESSED, 'false');

    tapAt(ON_PEPPER, pepperCrop());

    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expect(savePlantingButton()).toBeDisabled();
  });

  it.each(['{Enter}', ' '])('ignores %j on a sowing hole', async (key) => {
    const { user } = await openWithBrush({ bedId: GARDEN_IDS.seedbed });
    hole().focus();

    await user.keyboard(key);

    expect(hole()).toHaveAttribute(PRESSED, 'false');
  });

  it('still selects a sowing hole from the keyboard with Seleccionar', async () => {
    const { user } = await openInteractionPage({ bedId: GARDEN_IDS.seedbed });
    await user.click(namedButton(TOOL_NAMES.select));
    hole().focus();

    await user.keyboard('{Enter}');

    expect(hole()).toHaveAttribute(PRESSED, 'true');
  });

  it('tells assistive technology that the crops cannot be used', async () => {
    const { user } = await openWithNothingChosen();
    expect(pepperCrop()).toHaveAttribute('aria-disabled', 'true');

    await user.click(namedButton(TOOL_NAMES.select));

    expect(pepperCrop()).not.toHaveAttribute('aria-disabled');
  });
});

describe('LocationLayoutPage - strokes that start on a placed crop', () => {
  it('places the marked crops around it', async () => {
    const { user } = await openMarked();

    press(ON_PEPPER, pepperCrop());
    moveTo({ x: 380, y: 50 }, pepperCrop());

    expect(isStroking()).toBe(true);
    expect(conflictPreview()[0]).toMatchObject(ON_PEPPER);
    const placed = freePreview().length;
    expect(placed).toBeGreaterThan(0);
    release({ x: 380, y: 50 }, pepperCrop());

    expect(savePlantingButton()).toHaveAccessibleName(
      `Guardar cambios (${placed})`
    );
    expect(pepperCrop()).toHaveAccessibleName(PEPPER_AT_HOME);
    await user.click(undoButton());
    expect(unplacedCount()).toBe(6);
    expect(undoButton()).toBeDisabled();
  });

  it('sows the catalog plant around it', async () => {
    const { user } = await openWithCatalogPlant();
    await user.click(namedButton(PATTERN_NAMES.singleRow));

    press(ON_PEPPER, pepperCrop());
    moveTo({ x: 380, y: 50 }, pepperCrop());

    expect(conflictPreview()[0]).toMatchObject(ON_PEPPER);
    const sown = freePreview().length;
    expect(sown).toBeGreaterThan(0);
    release({ x: 380, y: 50 }, pepperCrop());

    expect(savePlantingButton()).toHaveAccessibleName(
      `Guardar cambios (${sown})`
    );
    expect(pepperCrop()).toHaveAccessibleName(PEPPER_AT_HOME);
  });

  it('sows nothing on a hole of a seedbed', async () => {
    const { user } = await openInteractionPage({ bedId: GARDEN_IDS.seedbed });
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));

    tapAt(ON_HOLE, hole());

    expect(hole()).toHaveAttribute(PRESSED, 'false');
    expect(savePlantingButton()).toBeDisabled();
    expect(
      screen.getAllByText(/^No se colocó ninguna planta/).length
    ).toBeGreaterThan(0);
  });

  it('places marked crops of a seedbed only off its holes', async () => {
    const garden = buildInteractionGarden();
    const [ground, seedbed] = garden.placedBeds;
    const page = await openInteractionPage({
      layout: {
        ...garden,
        placedBeds: [
          ground,
          {
            ...seedbed,
            crops: [
              ...seedbed.crops,
              { ...UNPLACED_BASIL, id: '44444444-4444-4444-8444-444444444461' }
            ]
          }
        ]
      },
      bedId: GARDEN_IDS.seedbed
    });
    await markUnplaced(page, BED_NAMES.seedbed);
    expect(markedCount(BED_NAMES.seedbed)).toBe(1);

    tapAt(ON_HOLE, hole());

    expect(hole()).toHaveAttribute(PRESSED, 'false');
    expect(unplacedCount(BED_NAMES.seedbed)).toBe(1);
    expect(savePlantingButton()).toBeDisabled();

    tapAt({ x: 270, y: 50 });

    expect(unplacedCount(BED_NAMES.seedbed)).toBe(0);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
  });
});

describe('LocationLayoutPage - previews over a placed crop', () => {
  it.each([
    ['marked crops', () => openMarked({ pattern: PATTERN_NAMES.doubleRow })],
    [
      'a catalog plant',
      async () => {
        const page = await openWithCatalogPlant();
        await page.user.click(namedButton(PATTERN_NAMES.doubleRow));
      }
    ]
  ])('match what the press does with %s', async (_choice, open) => {
    await open();
    hoverCanvas({ clientX: 118, clientY: 50 }, pepperCrop());
    const free = layoutCanvas().querySelectorAll(
      '.is-valid, .location-placement-layer__preview:not(.location-placement-layer__preview--collision)'
    ).length;

    tapAt({ x: 118, y: 50 }, pepperCrop());

    expect(savePlantingButton()).toHaveAccessibleName(
      free > 0 ? `Guardar cambios (${free})` : 'Guardar cambios'
    );
  });
});

describe('LocationLayoutPage - crops placed by the last stroke', () => {
  it('keeps them selected when a placed crop is pressed', async () => {
    await openMarked();
    drawStroke(PARTIAL_STROKE);
    expect(selectionFrame()).toBeInTheDocument();
    expect(selectedCrops()).toHaveLength(3);

    press(ON_PEPPER, pepperCrop());
    moveTo({ x: 102, y: 50 }, pepperCrop());
    release({ x: 102, y: 50 }, pepperCrop());

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expect(selectionFrame()).toBeInTheDocument();
    expect(selectedCrops()).toHaveLength(3);
  });

  it('moves them after choosing Seleccionar', async () => {
    const { user } = await openMarked({ count: 1 });
    drawStroke({ from: { x: 200, y: 50 }, to: { x: 200, y: 50 } });
    expect(namedButton(/^Albahaca en 200, 50/)).toHaveAttribute(
      PRESSED,
      'true'
    );

    await user.click(namedButton(TOOL_NAMES.select));
    press({ x: 200, y: 50 });
    moveTo(FREE_SPOT);
    release(FREE_SPOT);

    expect(namedButton(/^Albahaca en 300, 50/)).toBeInTheDocument();
  });
});
