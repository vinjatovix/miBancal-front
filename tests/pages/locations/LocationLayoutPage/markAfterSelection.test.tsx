import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildUnplacedGarden,
  buildUnplacedGround,
  GROUND_UNPLACED,
  PLACED_PEPPER
} from '../../../fixtures/locations/buildUnplacedGarden';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import {
  chooseBrush,
  namedButton,
  restoreLayoutPage,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  drawStroke,
  markedCount,
  markUnplaced,
  openGarden,
  openMarked,
  PARTIAL_STROKE,
  placementHint,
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

afterEach(restoreLayoutPage);

const PLACED_PEPPERS = [100, 200, 300].map((x, index) => ({
  ...PLACED_PEPPER,
  id: `55555555-5555-4555-8555-55555555550${index}`,
  position: { x, y: 50 }
}));

const AROUND_ALL_PEPPERS = {
  from: { x: 10, y: 5 },
  to: { x: 390, y: 95 }
} as const;

function actionBar(): HTMLElement {
  return screen.getByRole('toolbar', { name: 'Acciones de selección' });
}

function selectedCount(): string | undefined {
  return within(actionBar()).getByText(/^\d+ plantas? seleccionadas?$/)
    .textContent;
}

function selectionFrame(): Element | null {
  return layoutCanvas().querySelector('.bed-selection-bounding-box');
}

function selectedCrops(name: RegExp): readonly HTMLElement[] {
  return screen
    .queryAllByRole('button', { name })
    .filter((crop) => crop.getAttribute(PRESSED) === 'true');
}

function selectedPeppers(): readonly HTMLElement[] {
  return selectedCrops(/^Pimiento/);
}

async function openWithPeppersSelected() {
  const page = await openGarden(
    buildUnplacedGarden(
      buildUnplacedGround([...PLACED_PEPPERS, ...GROUND_UNPLACED])
    )
  );
  await page.user.click(namedButton(TOOL_NAMES.select));
  drawStroke(AROUND_ALL_PEPPERS);
  expect(selectedCount()).toBe('3 plantas seleccionadas');
  expect(selectionFrame()).toBeInTheDocument();
  return page;
}

describe('LocationLayoutPage - marking a crop with placed crops selected', () => {
  it('leaves only the marked crop selected and goes to the brush', async () => {
    const page = await openWithPeppersSelected();
    await chooseBrush(page.user);
    expect(selectedPeppers()).toHaveLength(3);

    await markUnplaced(page, BED_NAMES.ground, 1);

    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(PRESSED, 'true');
    expect(markedCount()).toBe(1);
    expect(selectedPeppers()).toHaveLength(0);
    expect(selectionFrame()).toBeNull();
    expect(placementHint()).toBe('Traza en Suelo para colocar 1 cultivo');
  });

  it('adds up the marks of the same bed', async () => {
    const page = await openWithPeppersSelected();
    await chooseBrush(page.user);
    expect(selectedPeppers()).toHaveLength(3);

    await markUnplaced(page, BED_NAMES.ground, 2);

    expect(markedCount()).toBe(2);
    expect(selectedPeppers()).toHaveLength(0);
  });

  it('drops the crops placed with a stroke and keeps the pending marks', async () => {
    const { user } = await openMarked({ count: 5 });
    drawStroke(PARTIAL_STROKE);
    expect(markedCount()).toBe(2);
    expect(selectionFrame()).toBeInTheDocument();
    expect(selectedCrops(/ en \d+, \d+ centímetros/)).toHaveLength(3);

    await user.click(namedButton(/^Seleccionar Tomate.*3 de 3/));

    expect(markedCount()).toBe(3);
    expect(selectionFrame()).toBeNull();

    await user.click(undoButton());
    expect(unplacedCount()).toBe(6);
    expect(markedCount()).toBe(3);
  });
});
