import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import {
  buildGroundBed,
  buildInteractionGarden,
  buildSeedbed,
  GARDEN_IDS,
  PEPPER,
  TOMATO,
  UNPLACED_BASIL
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildUnplacedBed } from '../../../fixtures/locations/buildLocationLayout';
import { omitKeys } from '../../../fixtures/omitKeys';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import {
  groundBed,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  placementPreviews,
  press,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  showUnplacedCrops,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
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

const PRESSED = 'aria-pressed';
const GREENHOUSE_MENU = 'Acciones de Norte';
const FREE_POINT = { x: 90, y: 220 };
const FULL_GARDEN = buildInteractionGarden();
const GARDEN_WITHOUT_PEPPER = buildInteractionGarden({
  placedBeds: [buildGroundBed([TOMATO, UNPLACED_BASIL]), buildSeedbed()]
});
const GARDEN_WITH_GREENHOUSE = buildInteractionGarden({
  greenhouses: [
    buildGreenhouseSummary({ name: 'Norte', position: { x: 500, y: 0 } })
  ]
});

function greenhouseWall(): Element {
  const wall = layoutCanvas().querySelector('.layout-greenhouse__wall-hit');
  if (!wall) throw new Error('The greenhouse wall is not drawn');
  return wall;
}

describe('LocationLayoutPage - elements that change with a refresh', () => {
  it('deselects a crop that loses its position', async () => {
    const { user, refresh } = await openInteractionPage();
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(pepperCrop());

    await refresh(
      buildInteractionGarden({
        placedBeds: [
          buildGroundBed([omitKeys(PEPPER, ['position']), TOMATO]),
          buildSeedbed()
        ]
      })
    );
    await refresh(FULL_GARDEN);

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
  });

  it('keeps a selected bed that leaves the plan for the tray', async () => {
    const { refresh } = await openInteractionPage({
      mode: MODE_NAMES.position,
      bedId: null
    });
    tapAt({ x: 100, y: 230 }, groundBed());

    await refresh(
      buildInteractionGarden({
        placedBeds: [buildSeedbed()],
        unplacedBeds: [buildUnplacedBed({ id: GARDEN_IDS.ground })]
      })
    );
    await refresh(FULL_GARDEN);

    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
  });

  it('does not select a removed greenhouse again when it returns', async () => {
    const { refresh } = await openInteractionPage({
      layout: GARDEN_WITH_GREENHOUSE,
      mode: MODE_NAMES.position,
      bedId: null
    });
    tapAt({ x: 500, y: 0 }, greenhouseWall());
    expect(namedButton(GREENHOUSE_MENU)).toBeInTheDocument();

    await refresh(FULL_GARDEN);
    await refresh(GARDEN_WITH_GREENHOUSE);

    expect(greenhouseWall()).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: GREENHOUSE_MENU })).toBeNull();
  });

  it('does not resume the drag of a removed greenhouse', async () => {
    const { refresh } = await openInteractionPage({
      layout: GARDEN_WITH_GREENHOUSE,
      mode: MODE_NAMES.position,
      bedId: null
    });
    press({ x: 500, y: 0 }, greenhouseWall());
    moveTo({ x: 500, y: 100 }, greenhouseWall());

    await refresh(FULL_GARDEN);
    await refresh(GARDEN_WITH_GREENHOUSE);
    const dropped = greenhouseWall().outerHTML;
    moveTo({ x: 500, y: 400 }, greenhouseWall());

    expect(greenhouseWall().outerHTML).toBe(dropped);
  });

  it('keeps the selection when a crop is missing during a save', async () => {
    let finishSave: (() => void) | undefined;
    vi.mocked(batchPlacePlantInstances).mockReturnValueOnce(
      new Promise((resolve) => {
        finishSave = () => resolve({ data: [] });
      })
    );
    const { user, refresh } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    tapAt(FREE_POINT);
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(pepperCrop());
    await user.click(savePlantingButton());
    await waitFor(() => expect(finishSave).toBeDefined());

    await refresh(GARDEN_WITHOUT_PEPPER);
    await refresh(FULL_GARDEN);
    finishSave?.();
    await waitFor(() =>
      expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios')
    );

    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');
  });

  it('stops waiting for a stroke when redoing places the marked crop', async () => {
    const { user } = await openInteractionPage();
    await showUnplacedCrops(user);
    await user.click(namedButton('Seleccionar Albahaca'));
    tapAt(FREE_POINT);
    await user.click(namedButton('Deshacer'));
    expect(namedButton('Seleccionar Albahaca')).toHaveAttribute(
      PRESSED,
      'true'
    );

    await user.click(namedButton('Rehacer'));

    expect(screen.queryByText(/^Traza en /)).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Seleccionar Albahaca' })
    ).toBeNull();
  });

  it('removes the preview of a dragged crop that is removed', async () => {
    const { user, refresh } = await openInteractionPage();
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(pepperCrop());
    press({ x: 50, y: 50 }, pepperCrop());
    moveTo({ x: 80, y: 50 });
    expect(placementPreviews()).toHaveLength(1);

    await refresh(GARDEN_WITHOUT_PEPPER);

    expect(placementPreviews()).toHaveLength(0);
  });
});
