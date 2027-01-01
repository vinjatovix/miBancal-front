import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { updateLocationLayout } from '../../../../src/services/locations.service';
import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import { buildInteractionGarden } from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  groundBed,
  moveTo,
  namedButton,
  openInteractionPage,
  press,
  release,
  restoreLayoutPage,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import {
  isDialogOpen,
  planMarkup,
  pressKey,
  waysToTrigger
} from '../../../test-utils/layoutOutcome';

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

const GREENHOUSES = [
  buildGreenhouseSummary({
    id: 'house-1',
    name: 'Norte',
    position: { x: 500, y: 0 }
  }),
  buildGreenhouseSummary({
    id: 'house-2',
    name: 'Sur',
    position: { x: 500, y: 600 }
  })
];
const POSITION = {
  mode: MODE_NAMES.position,
  layout: buildInteractionGarden({ greenhouses: GREENHOUSES })
};
const BED_MENU = 'Acciones del bancal Suelo';
const GREENHOUSE_MENU = 'Acciones de Norte';

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

function fromMenu(menu: string, item: RegExp) {
  return async (user: User) => {
    await user.click(namedButton(menu));
    await user.click(screen.getByRole('menuitem', { name: item }));
  };
}

function greenhouse(name: string): HTMLElement {
  return screen.getByRole('button', {
    name: new RegExp(`^Invernadero ${name}`)
  });
}

async function selectGreenhouse(user: User): Promise<void> {
  greenhouse('Norte').focus();
  await user.keyboard('{Enter}');
  greenhouse('Norte').blur();
}

function dragBed(): void {
  press({ x: 60, y: 60 }, groundBed());
  moveTo({ x: 60, y: 400 }, groundBed());
}

function isOnPlan(name: RegExp): boolean {
  return screen.queryByRole('button', { name }) !== null;
}

function isListedAsUnplaced(size: string): boolean {
  return screen.queryByText(size) !== null;
}

const BED_ACTIONS = waysToTrigger([
  {
    name: 'rotates',
    clickButton: fromMenu(BED_MENU, /^Rotar bancal/),
    keys: [{ key: 'r' }],
    hasHappened: () => groundBed().innerHTML.includes('rotate(90)')
  },
  {
    name: 'unplaces',
    clickButton: fromMenu(BED_MENU, /^Devolver a sin colocar/),
    keys: [{ key: 'u' }],
    hasHappened: () =>
      !isOnPlan(/^Bancal Suelo,/) && isListedAsUnplaced('120 cm × 240 cm')
  },
  {
    name: 'edits',
    clickButton: fromMenu(BED_MENU, /^Editar bancal/),
    keys: [{ key: 'e' }],
    hasHappened: () => isDialogOpen(/^Editar bancal/)
  },
  {
    name: 'duplicates',
    clickButton: fromMenu(BED_MENU, /^Duplicar bancal/),
    keys: [{ key: 'd' }, { key: 'd', ctrlKey: true }],
    hasHappened: () => isDialogOpen(/^Duplicar «Suelo»/)
  },
  {
    name: 'shows the pests of',
    clickButton: fromMenu(BED_MENU, /^Ver plagas y enfermedades/),
    keys: [{ key: 'p' }],
    hasHappened: () =>
      screen.queryByRole('tab', { selected: true, name: /Plagas/ }) !== null
  },
  {
    name: 'deletes',
    clickButton: fromMenu(BED_MENU, /^Eliminar bancal/),
    keys: [{ key: 'Delete' }],
    hasHappened: () => isDialogOpen(/^¿Eliminar el bancal\?.*Suelo/)
  }
]);

const GREENHOUSE_ACTIONS = waysToTrigger([
  {
    name: 'edits',
    clickButton: fromMenu(GREENHOUSE_MENU, /^Editar/),
    keys: [{ key: 'e' }],
    hasHappened: () => isDialogOpen(/^Editar invernadero/)
  },
  {
    name: 'rotates',
    clickButton: fromMenu(GREENHOUSE_MENU, /^Girar/),
    keys: [{ key: 'r' }],
    hasHappened: () =>
      greenhouse('Norte').getAttribute('transform')?.includes('rotate(90)') ===
      true
  },
  {
    name: 'unplaces',
    clickButton: fromMenu(GREENHOUSE_MENU, /^Sacar del plano/),
    keys: [{ key: 'u' }],
    hasHappened: () =>
      !isOnPlan(/^Invernadero Norte/) && isListedAsUnplaced('600 cm × 300 cm')
  },
  {
    name: 'deletes',
    clickButton: fromMenu(GREENHOUSE_MENU, /^Borrar/),
    keys: [{ key: 'Delete' }],
    hasHappened: () => isDialogOpen(/¿Borrar el invernadero «Norte»/)
  }
]);

describe('LocationLayoutPage - position shortcuts', () => {
  it.each(BED_ACTIONS)('$name the bed with $way', async (action) => {
    const { trigger, hasHappened } = action;
    const { user } = await openInteractionPage(POSITION);
    expect(hasHappened()).toBe(false);

    await trigger(user);

    await waitFor(() => expect(hasHappened()).toBe(true));
  });

  it.each(GREENHOUSE_ACTIONS)(
    '$name the greenhouse with $way',
    async (action) => {
      const { trigger, hasHappened } = action;
      const { user } = await openInteractionPage(POSITION);
      await selectGreenhouse(user);
      expect(hasHappened()).toBe(false);

      await trigger(user);

      await waitFor(() => expect(hasHappened()).toBe(true));
    }
  );

  it('asks before deleting a greenhouse only without unsaved changes', async () => {
    const { user } = await openInteractionPage(POSITION);
    await selectGreenhouse(user);
    pressKey('r');
    pressKey('Delete');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();

    pressKey('z', { ctrlKey: true });
    pressKey('Delete');
    expect(
      await screen.findByText(/^¿Borrar el invernadero «Norte»/)
    ).toBeInTheDocument();
  });

  it('repeats any other key that is held down', async () => {
    await openInteractionPage(POSITION);

    pressKey('r');
    pressKey('r', { repeat: true });

    expect(groundBed().innerHTML).toContain('rotate(180)');
  });

  it('leaves Ctrl+R to the browser', async () => {
    await openInteractionPage(POSITION);
    const before = planMarkup();

    expect(pressKey('r', { ctrlKey: true })).toBe(true);
    expect(pressKey('r', { metaKey: true })).toBe(true);

    expect(planMarkup()).toBe(before);
  });

  it('rotates only the focused greenhouse', async () => {
    const { user } = await openInteractionPage(POSITION);
    await selectGreenhouse(user);
    const selected = greenhouse('Norte').getAttribute('transform');
    const focused = greenhouse('Sur').getAttribute('transform');

    pressKey('r', {}, greenhouse('Sur'));

    expect(greenhouse('Norte').getAttribute('transform')).toBe(selected);
    expect(greenhouse('Sur').getAttribute('transform')).not.toBe(focused);
  });

  it.each(['ArrowRight', '[', ']'])(
    'keeps %s on a focused bed away from the general shortcuts',
    async (key) => {
      await openInteractionPage(POSITION);
      const onWindowKeyDown = vi.fn();
      window.addEventListener('keydown', onWindowKeyDown);
      const before = groundBed().innerHTML;

      pressKey(key, { shiftKey: true }, groundBed());
      window.removeEventListener('keydown', onWindowKeyDown);

      expect(groundBed().innerHTML).not.toBe(before);
      expect(onWindowKeyDown).not.toHaveBeenCalled();
    }
  );

  it('undoes and redoes with the keyboard', async () => {
    await openInteractionPage(POSITION);
    const before = groundBed().innerHTML;
    dragBed();
    release({ x: 60, y: 400 }, groundBed());
    const moved = groundBed().innerHTML;
    expect(moved).not.toBe(before);

    expect(pressKey('z', { ctrlKey: true })).toBe(false);
    expect(groundBed().innerHTML).toBe(before);

    expect(pressKey('Z', { metaKey: true, shiftKey: true })).toBe(false);
    expect(groundBed().innerHTML).toBe(moved);
  });

  it.each(['ArrowRight', '[', ']'])(
    'ignores %s on the bed being dragged',
    async (key) => {
      await openInteractionPage(POSITION);
      dragBed();
      const dragged = groundBed().innerHTML;

      pressKey(key, { shiftKey: true }, groundBed());
      expect(groundBed().innerHTML).toBe(dragged);

      release({ x: 60, y: 400 }, groundBed());
      pressKey(key, { shiftKey: true }, groundBed());
      expect(groundBed().innerHTML).not.toBe(dragged);
    }
  );

  it.each(['r', '[', ']'])(
    'ignores %s on the greenhouse being dragged',
    async (key) => {
      await openInteractionPage(POSITION);
      press({ x: 510, y: 10 }, greenhouse('Norte'));
      moveTo({ x: 700, y: 10 }, greenhouse('Norte'));
      const dragged = greenhouse('Norte').getAttribute('transform');

      pressKey(key, {}, greenhouse('Norte'));

      expect(greenhouse('Norte').getAttribute('transform')).toBe(dragged);
      expect(namedButton('Deshacer')).toBeDisabled();

      release({ x: 700, y: 10 }, greenhouse('Norte'));
      pressKey(key, {}, greenhouse('Norte'));
      expect(greenhouse('Norte').getAttribute('transform')).not.toBe(dragged);
    }
  );

  it('does not save while a bed is dragged', async () => {
    vi.mocked(updateLocationLayout).mockReturnValue(
      new Promise(() => undefined)
    );
    await openInteractionPage(POSITION);
    dragBed();

    expect(pressKey('s', { ctrlKey: true })).toBe(false);
    expect(updateLocationLayout).not.toHaveBeenCalled();

    release({ x: 60, y: 400 }, groundBed());
    pressKey('s', { ctrlKey: true });
    await waitFor(() => expect(updateLocationLayout).toHaveBeenCalledOnce());
  });
});
