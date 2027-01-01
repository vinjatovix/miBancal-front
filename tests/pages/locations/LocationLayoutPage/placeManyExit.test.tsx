import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildUnplacedGarden,
  buildUnplacedGround,
  GROUND_UNPLACED,
  PLACED_PEPPER
} from '../../../fixtures/locations/buildUnplacedGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  endCatalogDrag,
  goToMode,
  namedButton,
  release,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  showUnplacedCrops,
  startCatalogDrag,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  BED_NAMES,
  beginStroke,
  drawStroke,
  FULL_STROKE,
  isStroking,
  markedCount,
  markUnplaced,
  openGarden,
  openMarked,
  PARTIAL_STROKE,
  PATTERN_NAMES,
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

type User = Awaited<ReturnType<typeof openGarden>>['user'];

async function choosePepper(user: User): Promise<void> {
  await showCatalog(user);
  await user.click(namedButton('Sembrar Pimiento'));
}

describe('LocationLayoutPage - Escape with marked crops', () => {
  it('cancels the stroke, then removes the marks', async () => {
    const { user } = await openMarked();
    beginStroke(FULL_STROKE);

    await user.keyboard('{Escape}');
    expect(isStroking()).toBe(false);
    expect(markedCount()).toBe(6);
    release(FULL_STROKE.to);
    expect(savePlantingButton()).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(markedCount()).toBe(0);
  });

  it('takes one step while the key is held down', async () => {
    await openMarked();
    beginStroke(FULL_STROKE);

    pressKey('Escape');
    pressKey('Escape', { repeat: true });
    pressKey('Escape', { repeat: true });

    expect(isStroking()).toBe(false);
    expect(markedCount()).toBe(6);
  });

  it('cancels the stroke before leaving fullscreen', async () => {
    const { user } = await openMarked();
    await user.click(namedButton('Pantalla completa'));
    beginStroke(FULL_STROKE);

    pressKey('Escape');
    expect(isStroking()).toBe(false);
    expect(namedButton('Salir de pantalla completa')).toBeInTheDocument();

    pressKey('Escape');
    expect(namedButton('Pantalla completa')).toBeInTheDocument();
    expect(markedCount()).toBe(6);
  });
});

describe('LocationLayoutPage - leaving the marked crops', () => {
  it('unmarks a crop without leaving the brush', async () => {
    const page = await openMarked({ count: 2 });

    await markUnplaced(page, BED_NAMES.ground, 1);

    expect(markedCount()).toBe(1);
    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(PRESSED, 'true');
    expect(placementHint()).toBe('Traza en Suelo para colocar 1 cultivo');
  });

  it('trades the marks for the chosen plant and back', async () => {
    const page = await openMarked({ count: 2 });

    await choosePepper(page.user);
    const placing = screen.getByRole('group', { name: 'Colocar Pimiento' });
    await page.user.click(namedButton('Cambiar planta'));
    await showUnplacedCrops(page.user);
    expect(markedCount()).toBe(0);

    await markUnplaced(page, BED_NAMES.ground, 1);
    expect(markedCount()).toBe(1);
    expect(placing).not.toBeInTheDocument();
  });

  it('sows the chosen plant after undoing the placed crop, which comes back unmarked', async () => {
    const { user } = await openMarked({
      count: 1,
      pattern: PATTERN_NAMES.individual
    });
    tapAt({ x: 300, y: 50 });
    await choosePepper(user);
    await user.click(undoButton());

    tapAt({ x: 250, y: 50 });

    expect(screen.getAllByRole('button', { name: /^Pimiento/ })).toHaveLength(
      2
    );
    await user.click(namedButton('Cambiar planta'));
    await showUnplacedCrops(user);
    expect(markedCount()).toBe(0);
    expect(placementHint()).toBeNull();
    expect(unplacedCount()).toBe(6);
  });

  it('keeps the marks when a catalog plant is dragged', async () => {
    const { user } = await openMarked();
    await showCatalog(user);

    startCatalogDrag('Pimiento', 'plant-3');
    endCatalogDrag('Pimiento');

    await showUnplacedCrops(user);
    expect(markedCount()).toBe(6);
    expect(placementHint()).not.toBeNull();
  });

  it('removes the marks when the mode changes', async () => {
    const { user } = await openMarked();

    await goToMode(user, MODE_NAMES.read);
    await goToMode(user, MODE_NAMES.plants);

    expect(markedCount()).toBe(0);
  });

  it('keeps the marks without the stroke when leaving is cancelled', async () => {
    const { user } = await openMarked();
    drawStroke(PARTIAL_STROKE);
    beginStroke(FULL_STROKE);

    await user.keyboard('1');
    await user.click(
      await screen.findByRole('button', { name: 'Seguir editando' })
    );

    expect(isStroking()).toBe(false);
    expect(markedCount()).toBe(3);
  });
});

describe('LocationLayoutPage - marked crops that disappear', () => {
  it('ends the stroke when the server loses a crop, and does not mark it again', async () => {
    const { refresh } = await openMarked();
    beginStroke(FULL_STROKE);

    await refresh(
      buildUnplacedGarden(
        buildUnplacedGround([PLACED_PEPPER, ...GROUND_UNPLACED.slice(1)])
      )
    );
    expect(isStroking()).toBe(false);
    await refresh(buildUnplacedGarden());

    expect(unplacedCount()).toBe(6);
    expect(markedCount()).toBe(5);
  });

  it('ends the stroke when the server loses the bed', async () => {
    const { refresh } = await openMarked();
    beginStroke(FULL_STROKE);

    await refresh(buildUnplacedGarden(null));
    await refresh(buildUnplacedGarden());

    expect(isStroking()).toBe(false);
    expect(markedCount()).toBe(0);
  });

  it('keeps every crop marked after discarding', async () => {
    const { user } = await openMarked();
    drawStroke(PARTIAL_STROKE);
    expect(unplacedCount()).toBe(3);

    await user.click(namedButton('Descartar cambios'));
    await user.click(await screen.findByRole('button', { name: 'Descartar' }));

    expect(markedCount()).toBe(6);
    drawStroke(FULL_STROKE);
    expect(unplacedCount()).toBe(0);
  });
});
