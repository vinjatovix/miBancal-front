import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POINTER_KINDS } from '../../../../src/components/beds/layout/utils/pointerThreshold';
import { updateLocationLayout } from '../../../../src/services/locations.service';
import { createDeferred } from '../../../test-utils/createDeferred';
import { mousePointer } from '../../../test-utils/layoutCursorPreviewPage';
import {
  groundBed,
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
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  greenhouse,
  POSITION_GARDEN
} from '../../../test-utils/planChangeWays';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';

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

async function pressAfterRotating(itemOf: () => HTMLElement) {
  const response = createDeferred<never>();
  vi.mocked(updateLocationLayout).mockReturnValue(response.promise);
  await openInteractionPage({
    mode: MODE_NAMES.position,
    layout: POSITION_GARDEN
  });
  pressKey('r');
  touch(itemOf());
  return response;
}

function itemsMarkup(): readonly string[] {
  return [groundBed(), greenhouse()].map(({ outerHTML }) => outerHTML);
}

describe('LocationLayoutPage - long press interrupted by a save', () => {
  const ITEMS = [
    ['bed', groundBed],
    ['greenhouse', greenhouse]
  ] as const;

  it.each(ITEMS)('drags a pressed %s without a save', async (_item, itemOf) => {
    await pressAfterRotating(itemOf);
    await waitForLongPress();
    const before = itemsMarkup();

    moveTo({ x: 700, y: 700 }, itemOf());

    expect(itemsMarkup()).not.toEqual(before);
  });

  it.each(ITEMS)('does not drag a pressed %s', async (_item, itemOf) => {
    const response = await pressAfterRotating(itemOf);
    const before = itemsMarkup();

    pressKey('s', { ctrlKey: true });
    await waitFor(() => expect(updateLocationLayout).toHaveBeenCalledOnce());
    await act(async () => response.reject(new TypeError('Failed to fetch')));
    await waitForLongPress();
    moveTo({ x: 700, y: 700 }, itemOf());

    expect(itemsMarkup()).toEqual(before);
  });
});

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
