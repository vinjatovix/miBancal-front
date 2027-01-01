import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getBedList } from '../../../../src/services/beds.service';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances
} from '../../../../src/services/plantInstances.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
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
  selectPepper,
  showCatalog,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  isDialogOpen,
  pepperCropCount,
  planMarkup,
  pressKey,
  waysToTrigger,
  withButton
} from '../../../test-utils/layoutOutcome';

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

beforeEach(() => {
  vi.mocked(getBedList).mockResolvedValue([]);
});

const PRESSED = 'aria-pressed';
const PATTERNS = {
  individual: 'Individual',
  single: 'Hilera simple',
  double: 'Doble hilera',
  staggered: 'Tresbolillo (triangular)'
} as const;
const SEEDBED = { bedId: GARDEN_IDS.seedbed };
const FREE_POINT = { x: 90, y: 220 };

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

const SELECTION_ACTIONS = waysToTrigger([
  {
    name: 'creates a reminder',
    clickButton: withButton('Crear recordatorio'),
    keys: [{ key: 'c' }],
    hasHappened: () => isDialogOpen(/Suelo.*Pimiento/)
  },
  {
    name: 'transplants',
    clickButton: withButton('Trasplantar'),
    keys: [{ key: 't' }],
    hasHappened: () => isDialogOpen(/^Trasplantar Pimiento/)
  },
  {
    name: 'removes from the bed',
    clickButton: withButton(/^Retirar del bancal/),
    keys: [{ key: 'r' }],
    hasHappened: () => isDialogOpen(/^Retirar Pimiento del bancal/)
  },
  {
    name: 'duplicates',
    clickButton: withButton(/^Duplicar seleccionadas/),
    keys: [{ key: 'd' }, { key: 'd', ctrlKey: true }],
    hasHappened: () => pepperCropCount() === 2
  },
  {
    name: 'deletes',
    clickButton: withButton(/^Eliminar seleccionadas/),
    keys: [{ key: 'Delete' }],
    hasHappened: () => pepperCropCount() === 0
  }
]);

async function sowBasil(user: User): Promise<void> {
  await showCatalog(user);
  await user.click(namedButton('Sembrar Albahaca'));
  await user.click(namedButton(PATTERNS.individual));
  tapAt(FREE_POINT);
}

async function openStroke() {
  const page = await openInteractionPage();
  await sowBasil(page.user);
  press({ x: 20, y: 100 });
  moveTo({ x: 20, y: 190 });
  return page;
}

describe('LocationLayoutPage - selection shortcuts', () => {
  it.each(SELECTION_ACTIONS)('$name with $way', async (action) => {
    const { user } = await openInteractionPage();
    await selectPepper(user);
    expect(action.hasHappened()).toBe(false);

    await action.trigger(user);

    await waitFor(() => expect(action.hasHappened()).toBe(true));
  });

  it('activates the individual brush on P', async () => {
    const { user } = await openInteractionPage();
    await chooseBrush(user);
    await user.click(namedButton(PATTERNS.double));
    await selectPepper(user);

    pressKey('p');

    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(PRESSED, 'true');
    expect(namedButton(PATTERNS.individual)).toHaveAttribute(PRESSED, 'true');
  });

  it('keeps the remembered pattern on P over a seedbed', async () => {
    const { user } = await openInteractionPage();
    await chooseBrush(user);
    await user.click(namedButton(PATTERNS.double));
    await user.click(namedButton(TOOL_NAMES.select));
    tapAt({ x: 280, y: 90 });

    pressKey('p');
    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(PRESSED, 'true');
    tapAt(FREE_POINT);

    expect(namedButton(PATTERNS.double)).toHaveAttribute(PRESSED, 'true');
  });
});

describe('LocationLayoutPage - brush shortcuts', () => {
  it('changes the pattern while its bar is visible', async () => {
    const { user } = await openInteractionPage();
    await chooseBrush(user);

    for (const [key, pattern] of [
      ['h', PATTERNS.single],
      ['d', PATTERNS.double],
      ['t', PATTERNS.staggered],
      ['p', PATTERNS.individual]
    ]) {
      pressKey(key);
      expect(namedButton(pattern)).toHaveAttribute(PRESSED, 'true');
    }
  });

  it('does not change the pattern on a seedbed', async () => {
    const { user } = await openInteractionPage(SEEDBED);
    await chooseBrush(user);

    ['h', 'd', 't'].forEach((key) => expect(pressKey(key)).toBe(true));
    tapAt(FREE_POINT);

    expect(namedButton(PATTERNS.individual)).toHaveAttribute(PRESSED, 'true');
  });

  it('returns to the last pattern on B', async () => {
    const { user } = await openInteractionPage();
    await chooseBrush(user);
    pressKey('t');
    await user.click(namedButton(TOOL_NAMES.select));

    pressKey('b');

    expect(namedButton(PATTERNS.staggered)).toHaveAttribute(PRESSED, 'true');
  });

  it('releases the chosen plant on V', async () => {
    const { user } = await openInteractionPage();
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));
    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(PRESSED, 'true');

    pressKey('v');

    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
    expect(namedButton('Sembrar Albahaca')).toHaveAttribute(PRESSED, 'false');
  });

  it('ignores the actions of the selected crops', async () => {
    const { user } = await openInteractionPage();
    await selectPepper(user);
    await chooseBrush(user);
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');

    ['c', 'r', 'Delete'].forEach((key) => pressKey(key));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(pepperCropCount()).toBe(1);
  });

  it('changes the pattern on D and duplicates nothing with crops selected', async () => {
    const { user } = await openInteractionPage();
    await selectPepper(user);
    pressKey('b');
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');

    pressKey('d');

    expect(namedButton(PATTERNS.double)).toHaveAttribute(PRESSED, 'true');
    expect(savePlantingButton()).toBeDisabled();

    pressKey('d', { ctrlKey: true });
    expect(pepperCropCount()).toBe(1);
    expect(savePlantingButton()).toBeDisabled();
  });
});

describe('LocationLayoutPage - planting history and saving', () => {
  it('saves the planting on Ctrl+S', async () => {
    const { user } = await openInteractionPage();
    await sowBasil(user);

    expect(pressKey('s', { ctrlKey: true })).toBe(false);

    await waitFor(() =>
      expect(batchPlacePlantInstances).toHaveBeenCalledOnce()
    );
  });

  it('undoes and redoes a sown crop', async () => {
    const { user } = await openInteractionPage();
    await sowBasil(user);
    const sown = planMarkup();

    expect(pressKey('z', { ctrlKey: true })).toBe(false);
    expect(savePlantingButton()).toBeDisabled();
    expect(planMarkup()).not.toBe(sown);

    expect(pressKey('Z', { metaKey: true, shiftKey: true })).toBe(false);
    expect(savePlantingButton()).toBeEnabled();
    expect(planMarkup()).toBe(sown);
  });

  it('ignores action, pattern and history keys during a stroke', async () => {
    const { user } = await openStroke();
    const before = planMarkup();

    ['c', 'r', 'd', 't', 'h', 'p', 'Delete'].forEach((key) => pressKey(key));
    pressKey('z', { ctrlKey: true });
    pressKey('d', { ctrlKey: true });

    expect(planMarkup()).toBe(before);
    expect(namedButton(PATTERNS.individual)).toHaveAttribute(PRESSED, 'true');
    expect(namedButton('Guardar cambios (1)')).toBeEnabled();

    release({ x: 20, y: 190 });
    await selectPepper(user);
    pressKey('Delete');
    expect(pepperCropCount()).toBe(0);
  });

  it('saves on Ctrl+S only after the stroke is released', async () => {
    await openStroke();

    expect(pressKey('s', { ctrlKey: true })).toBe(false);
    expect(batchPlacePlantInstances).not.toHaveBeenCalled();

    release({ x: 20, y: 190 });
    pressKey('s', { ctrlKey: true });
    await waitFor(() =>
      expect(batchPlacePlantInstances).toHaveBeenCalledOnce()
    );
  });

  it('ignores the selection keys while saving', async () => {
    vi.mocked(batchPlacePlantInstances).mockReturnValue(
      new Promise(() => undefined)
    );
    const { user } = await openInteractionPage();
    await sowBasil(user);
    await selectPepper(user);
    pressKey('s', { ctrlKey: true });
    await waitFor(() =>
      expect(batchPlacePlantInstances).toHaveBeenCalledOnce()
    );
    const before = planMarkup();

    ['c', 't', 'r', 'p', 'b', 'd', 'Delete'].forEach((key) => pressKey(key));
    pressKey('d', { ctrlKey: true });

    expect(planMarkup()).toBe(before);
    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
    expect(batchRemovePlantInstances).not.toHaveBeenCalled();
  });
});
