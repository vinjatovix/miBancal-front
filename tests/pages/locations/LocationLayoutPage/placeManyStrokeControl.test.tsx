import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchUpdatePlantInstances } from '../../../../src/services/plantInstances.service';
import {
  buildUnplacedGarden,
  buildUnplacedGround,
  GROUND_UNPLACED,
  PLACED_PEPPER
} from '../../../fixtures/locations/buildUnplacedGarden';
import { TOMATO } from '../../../fixtures/locations/buildInteractionGarden';
import {
  layoutCanvas,
  mousePointer
} from '../../../test-utils/layoutCursorPreviewPage';
import {
  associationLine,
  groundBed,
  isTransparent,
  moveTo,
  namedButton,
  pepperCrop,
  press,
  release,
  restoreLayoutPage,
  savePlantingButton,
  serveAssociation,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  beginStroke,
  drawStroke,
  freePreview,
  FULL_STROKE,
  isStroking,
  markedCount,
  openMarked,
  PARTIAL_STROKE,
  PATTERN_NAMES,
  placementHint,
  PRESSED,
  redoButton,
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

const ON_PEPPER = { x: 100, y: 50 };
const OUTSIDE = { x: 380, y: 900 };
const IN_SECOND_BED = { x: 50, y: 250 };

describe('LocationLayoutPage - controlling the stroke of marked crops', () => {
  it('places what the preview shows when released outside the bed', async () => {
    await openMarked();
    beginStroke(PARTIAL_STROKE);
    moveTo(OUTSIDE);
    const previewed = freePreview().length;

    release(OUTSIDE);

    expect(previewed).toBe(3);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (3)');
  });

  it('places nothing when the system cancels the stroke', async () => {
    await openMarked();
    beginStroke(FULL_STROKE);
    expect(isStroking()).toBe(true);

    fireEvent.pointerCancel(layoutCanvas(), mousePointer());

    expect(isStroking()).toBe(false);
    expect(markedCount()).toBe(6);
    expect(savePlantingButton()).toBeDisabled();
  });

  it('adds one undo step and one warning when released on a crop', async () => {
    const { user } = await openMarked();
    beginStroke({ from: PARTIAL_STROKE.from, to: ON_PEPPER });

    release(ON_PEPPER, pepperCrop());

    expect(await screen.findAllByText(/^Cultivos colocados/)).toHaveLength(1);
    expect(unplacedCount()).toBe(3);
    await user.click(undoButton());
    expect(unplacedCount()).toBe(6);
    expect(undoButton()).toBeDisabled();
  });

  it('starts the stroke on an association line', async () => {
    serveAssociation();
    const tomato = { ...TOMATO, position: { x: 200, y: 50 } };
    await openMarked({
      layout: buildUnplacedGarden(
        buildUnplacedGround([PLACED_PEPPER, tomato, ...GROUND_UNPLACED])
      )
    });
    expect(isTransparent(associationLine())).toBe(true);

    press({ x: 150, y: 20 }, associationLine());
    moveTo({ x: 380, y: 20 });
    release({ x: 380, y: 20 });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(unplacedCount()).toBe(0);
  });

  it('activates another bed without placing', async () => {
    await openMarked();

    beginStroke({ from: IN_SECOND_BED, to: { x: 150, y: 250 } });
    expect(isStroking()).toBe(false);
    release({ x: 150, y: 250 });

    expect(savePlantingButton()).toBeDisabled();
    expect(groundBed()).toHaveAttribute(PRESSED, 'false');
    expect(markedCount()).toBe(6);
  });

  it('starts the stroke in the only bed after deselecting it', async () => {
    const onlyBed = {
      ...buildUnplacedGarden(),
      placedBeds: [buildUnplacedGround()]
    };
    await openMarked({ layout: onlyBed });
    tapAt(OUTSIDE);
    expect(groundBed()).toHaveAttribute(PRESSED, 'false');
    expect(placementHint()).toBe('Traza en Suelo para colocar 6 cultivos');

    drawStroke(FULL_STROKE);

    expect(unplacedCount()).toBe(0);
  });

  it('ends the stroke in its bed although another one appears', async () => {
    const garden = buildUnplacedGarden();
    const { refresh } = await openMarked({
      layout: { ...garden, placedBeds: [buildUnplacedGround()] }
    });
    tapAt(OUTSIDE);
    beginStroke(FULL_STROKE);

    await refresh(garden);
    expect(isStroking()).toBe(true);
    release(FULL_STROKE.to);

    expect(unplacedCount()).toBe(0);
  });

  it('blocks the other actions during the stroke', async () => {
    const { user } = await openMarked();
    drawStroke(PARTIAL_STROKE);
    drawStroke({ from: { x: 240, y: 50 }, to: { x: 245, y: 50 } });
    await user.click(undoButton());
    const actions = () => [
      ...Object.values(PATTERN_NAMES).map((name) => namedButton(name)),
      undoButton(),
      redoButton(),
      ...screen.getAllByRole('button', { name: /^Seleccionar Tomate/ })
    ];
    actions().forEach((action) => expect(action).toBeEnabled());

    beginStroke(FULL_STROKE);

    actions().forEach((action) => expect(action).toBeDisabled());
  });

  it('neither saves nor lets the browser save during the stroke', async () => {
    await openMarked();
    drawStroke(PARTIAL_STROKE);
    beginStroke(FULL_STROKE);

    expect(pressKey('s', { ctrlKey: true })).toBe(false);
    expect(pressKey('s', { metaKey: true })).toBe(false);

    expect(batchUpdatePlantInstances).not.toHaveBeenCalled();
    expect(isStroking()).toBe(true);
  });
});
