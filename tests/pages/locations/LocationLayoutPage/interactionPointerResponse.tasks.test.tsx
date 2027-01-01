import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { transplantPlantInstances } from '../../../../src/services/plantInstances.service';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import {
  chooseTransplant,
  DESTINATION_POINT,
  PEPPER_TO_OTHER_LOCATION,
  placeTransplant,
  submitTransplant,
  transplantBar
} from '../../../test-utils/interactionTransplantPage';
import {
  associationLine,
  dragPlantOver,
  dropPlantAt,
  groundBed,
  isTransparent,
  namedButton,
  openInteractionPage,
  pepperCrop,
  placementPreviews,
  restoreLayoutPage,
  savePlantingButton,
  serveAssociation,
  showCatalog,
  showUnplacedCrops,
  startCatalogDrag,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';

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
const FREE_POINT = { x: 90, y: 220 };

function confirmButton(): HTMLElement {
  return namedButton('Confirmar trasplante');
}

function distributedCrops(): NodeListOf<Element> {
  return layoutCanvas().querySelectorAll('.transplant-placement-layer__center');
}

describe('LocationLayoutPage - pointer response during a task', () => {
  it('only drops the plant dragged from the catalog', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);

    startCatalogDrag('Albahaca', 'plant-2');
    dragPlantOver(FREE_POINT, 'plant-2');
    expect(placementPreviews()).toHaveLength(1);
    expect(savePlantingButton()).toBeDisabled();

    dropPlantAt(FREE_POINT, 'plant-2');

    expect(placementPreviews()).toHaveLength(0);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
  });

  it('places the marked crop only on its bed', async () => {
    const { user } = await openInteractionPage();
    await showUnplacedCrops(user);
    await user.click(namedButton('Seleccionar Albahaca'));
    expect(isTransparent(associationLine())).toBe(true);

    tapAt({ x: 50, y: 50 }, pepperCrop());
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');

    tapAt({ x: 280, y: 80 });
    expect(savePlantingButton()).toBeDisabled();
    expect(namedButton('Seleccionar Albahaca')).toHaveAttribute(
      PRESSED,
      'true'
    );

    tapAt(FREE_POINT);
    tapAt(FREE_POINT);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
  });

  it('only answers in the dialog while choosing the destination', async () => {
    const { dialog } = await chooseTransplant();

    tapAt(DESTINATION_POINT);

    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: MODE_NAMES.read })).toBeDisabled();
    expect(transplantBar()).toBeNull();
    expect(distributedCrops()).toHaveLength(0);
  });

  it('distributes the transplanted crops on the destination', async () => {
    await placeTransplant();
    expect(isTransparent(associationLine())).toBe(true);
    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');

    tapAt(DESTINATION_POINT);

    expect(distributedCrops()).toHaveLength(1);
    expect(confirmButton()).not.toHaveAttribute('aria-disabled');
  });

  it('answers nothing while the transplant is being sent', async () => {
    const { user } = await submitTransplant();
    expect(transplantPlantInstances).toHaveBeenCalledOnce();
    const placed = distributedCrops()[0].outerHTML;

    tapAt({ x: 280, y: 20 });
    tapAt({ x: 100, y: 230 }, groundBed());
    await user.keyboard('{Escape}');

    expect(distributedCrops()).toHaveLength(1);
    expect(distributedCrops()[0].outerHTML).toBe(placed);
    expect(transplantBar()).toBeInTheDocument();
    expect(transplantPlantInstances).toHaveBeenCalledOnce();
  });

  it('only answers in the result when the transplant is done', async () => {
    vi.mocked(transplantPlantInstances).mockResolvedValue([]);
    const { user, dialog } = await chooseTransplant(
      undefined,
      PEPPER_TO_OTHER_LOCATION
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Dejar sin colocar' })
    );
    const result = await screen.findByRole('dialog', {
      name: 'Trasplante hecho'
    });
    tapAt(DESTINATION_POINT);
    expect(transplantBar()).toBeNull();
    expect(distributedCrops()).toHaveLength(0);

    await user.click(within(result).getByRole('button', { name: 'Cerrar' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
