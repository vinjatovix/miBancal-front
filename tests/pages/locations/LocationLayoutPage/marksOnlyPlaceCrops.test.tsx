import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getLocationLayout } from '../../../../src/services/locations.service';
import { batchUpdatePlantInstances } from '../../../../src/services/plantInstances.service';
import {
  buildUnplacedGarden,
  buildUnplacedGround,
  GROUND_UNPLACED,
  PLACED_PEPPER
} from '../../../fixtures/locations/buildUnplacedGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  isInactive,
  goToMode,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  drawStroke,
  FULL_STROKE,
  markedCount,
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

afterEach(() => {
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

type User = Awaited<ReturnType<typeof openMarked>>['user'];

function emulateTouch(): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  }));
}

function actionBar(): HTMLElement | null {
  return screen.queryByRole('toolbar', { name: 'Acciones de selección' });
}

function placedBasils(): readonly HTMLElement[] {
  return screen.queryAllByRole('button', { name: /^Albahaca en / });
}

function selectedBasils(): readonly HTMLElement[] {
  return placedBasils().filter((crop) => crop.getAttribute(PRESSED) === 'true');
}

const LEAVE_BRUSH = [
  ['the V key', (user: User) => user.keyboard('v')],
  [
    'the select button',
    (user: User) => user.click(namedButton(TOOL_NAMES.select))
  ]
] as const;

describe('LocationLayoutPage - leaving the brush with marked crops', () => {
  it.each(LEAVE_BRUSH)(
    'removes the marks with %s and does not bring them back',
    async (_way, leave) => {
      const { user } = await openMarked({ count: 2 });

      await leave(user);
      expect(markedCount()).toBe(0);
      expect(screen.queryByText(/seleccionadas?$/)).toBeNull();

      await user.keyboard('b');
      expect(markedCount()).toBe(0);
      expect(placementHint()).toBeNull();
    }
  );

  it.each(LEAVE_BRUSH)(
    'keeps the crops of the last stroke selected with %s',
    async (_way, leave) => {
      const { user } = await openMarked();
      drawStroke(PARTIAL_STROKE);
      expect(markedCount()).toBe(3);

      await leave(user);

      expect(markedCount()).toBe(0);
      expect(selectedBasils()).toHaveLength(3);
      expect(actionBar()).toHaveTextContent('3 plantas seleccionadas');
    }
  );

  it('removes the marks when the mode changes', async () => {
    const { user } = await openMarked({ count: 2 });

    await goToMode(user, MODE_NAMES.position);
    await goToMode(user, MODE_NAMES.plants);

    expect(markedCount()).toBe(0);
  });

  it('returns the crops marked when the stroke is undone with the brush', async () => {
    const { user } = await openMarked({ count: 2 });
    drawStroke(FULL_STROKE);

    await user.click(undoButton());

    expect(markedCount()).toBe(2);
  });

  it('returns the crops unmarked when the stroke is undone with the select tool', async () => {
    const { user } = await openMarked({ count: 2 });
    drawStroke(FULL_STROKE);
    await user.keyboard('v');

    await user.click(undoButton());
    expect(unplacedCount()).toBe(6);
    expect(markedCount()).toBe(0);
    expect(screen.queryByText(/seleccionadas?$/)).toBeNull();

    await user.keyboard('b');
    expect(markedCount()).toBe(0);
  });

  it('returns the crops unmarked when they are discarded with the select tool', async () => {
    const { user } = await openMarked({ count: 2 });
    drawStroke(FULL_STROKE);
    await user.keyboard('v');

    await user.click(namedButton('Descartar cambios'));
    await user.click(await screen.findByRole('button', { name: 'Descartar' }));
    await user.keyboard('b');

    expect(unplacedCount()).toBe(6);
    expect(markedCount()).toBe(0);
  });
});

describe.each([
  ['a mouse', () => undefined],
  ['a finger', emulateTouch]
])('LocationLayoutPage - marked crops with %s', (_pointer, emulate) => {
  beforeEach(emulate);

  it('offers no action besides placing them', async () => {
    await openMarked();
    expect(actionBar()).toBeNull();
    expect(screen.queryByRole('button', { name: /^Acciones/ })).toBeNull();
    expect(placementHint()).toBe('Traza en Suelo para colocar 6 cultivos');

    drawStroke(PARTIAL_STROKE);

    expect(markedCount()).toBe(3);
    expect(actionBar()).toBeNull();
    expect(screen.queryByRole('button', { name: /^Acciones/ })).toBeNull();
  });
});

describe('LocationLayoutPage - unplaced crops on a touch device', () => {
  beforeEach(emulateTouch);

  it('shows the list before the patterns', async () => {
    await openMarked({ count: 1 });

    const list = screen.getByRole('region', { name: 'Cultivos sin sitio' });
    expect(
      list.compareDocumentPosition(namedButton(PATTERN_NAMES.doubleRow)) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});

describe('LocationLayoutPage - shortcuts with marked crops', () => {
  const EVERY_ACTION =
    'crtd{Delete}{Backspace}{Control>}d{/Control}{Meta>}d{/Meta}';

  it('acts on no unplaced crop', async () => {
    const { user } = await openMarked({ count: 2 });

    await user.keyboard(EVERY_ACTION);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(unplacedCount()).toBe(6);
    expect(markedCount()).toBe(2);
    expect(savePlantingButton()).toBeDisabled();
  });

  it('touches neither the marks nor the placed crops after a partial stroke', async () => {
    const { user } = await openMarked();
    drawStroke(PARTIAL_STROKE);

    await user.keyboard(EVERY_ACTION);

    expect(placedBasils()).toHaveLength(3);
    expect(markedCount()).toBe(3);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (3)');
  });

  it('does not add an unplaced crop to the selection with Shift', async () => {
    const { user } = await openMarked({ count: 2 });
    await user.keyboard('v{Shift>}');
    await user.click(namedButton(/^Pimiento/));
    await user.keyboard('{/Shift}');
    expect(actionBar()).toHaveTextContent('1 planta seleccionada');

    await user.keyboard('{Delete}');

    expect(unplacedCount()).toBe(6);
  });

  it('blocks the patterns and Escape while saving', async () => {
    vi.mocked(batchUpdatePlantInstances).mockReturnValueOnce(
      new Promise(() => undefined)
    );
    const { user } = await openMarked();
    drawStroke(PARTIAL_STROKE);

    await user.click(savePlantingButton());
    expect(await screen.findByText('Guardando...')).toBeInTheDocument();
    await user.keyboard('{Escape}');

    expect(markedCount()).toBe(3);
    expect(isInactive(namedButton(PATTERN_NAMES.doubleRow))).toBe(true);
  });

  it('keeps the crops of the stroke selected after saving with the select tool', async () => {
    const { user } = await openMarked({ count: 2 });
    drawStroke(FULL_STROKE);
    await user.keyboard('v');

    vi.mocked(getLocationLayout).mockResolvedValue({
      layout: buildUnplacedGarden(
        buildUnplacedGround([
          PLACED_PEPPER,
          { ...GROUND_UNPLACED[0], position: { x: 20, y: 50 } },
          { ...GROUND_UNPLACED[1], position: { x: 380, y: 50 } },
          ...GROUND_UNPLACED.slice(2)
        ])
      ),
      etag: '"2"'
    });

    await user.click(savePlantingButton());

    await waitFor(() => expect(isInactive(savePlantingButton())).toBe(true));
    await waitFor(() =>
      expect(screen.queryByText('Guardando...')).not.toBeInTheDocument()
    );
    expect(batchUpdatePlantInstances).toHaveBeenCalledTimes(1);
    expect(actionBar()).toHaveTextContent('2 plantas seleccionadas');
  });
});
