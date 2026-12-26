import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POINTER_KINDS } from '../../../../src/components/beds/layout/utils/pointerThreshold';
import { mousePointer } from '../../../test-utils/layoutCursorPreviewPage';
import {
  groundBed,
  MODE_NAMES,
  moveTo,
  namedButton,
  openInteractionPage,
  pepperCrop,
  placementPreviews,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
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

const LONG_PRESS_MS = 300;

function touch(target: Element): void {
  fireEvent.pointerDown(
    target,
    mousePointer({ pointerType: POINTER_KINDS.touch, buttons: 1 })
  );
}

async function waitForLongPress(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, LONG_PRESS_MS + 50);
    });
  });
}

describe('LocationLayoutPage - long press interrupted by a mode change', () => {
  it('stays in read mode after leaving a pressed bed', async () => {
    const { user } = await openInteractionPage({ mode: MODE_NAMES.position });
    touch(groundBed());

    await user.keyboard('1');
    await waitForLongPress();

    expect(screen.getByRole('radio', { name: MODE_NAMES.read })).toBeChecked();
  });

  it('rotates a bed from its menu while it is still pressed', async () => {
    const { user } = await openInteractionPage({ mode: MODE_NAMES.position });
    touch(groundBed());
    await waitForLongPress();

    await user.click(namedButton('Acciones del bancal Suelo'));
    await user.click(screen.getByRole('menuitem', { name: /^Rotar bancal/ }));

    expect(groundBed().innerHTML).toContain('rotate(90)');
  });

  it('neither drags a pressed crop nor sows behind the confirmation', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    tapAt({ x: 90, y: 220 });
    touch(pepperCrop());

    await user.keyboard('1');
    await waitForLongPress();
    await user.click(namedButton('Seguir editando'));
    moveTo({ x: 80, y: 50 }, pepperCrop());

    expect(placementPreviews()).toHaveLength(0);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (1)');
  });
});
