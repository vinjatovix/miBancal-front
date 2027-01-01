import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubTouchScreen } from '../../../test-utils/cropDetailsPage';
import {
  chooseBrush,
  finishPlacing,
  goToMode,
  isInactive,
  moveTo,
  namedButton,
  openInteractionPage,
  press,
  release,
  restoreLayoutPage,
  restSowingTool,
  showCatalog,
  showUnplacedCrops,
  startPlacing,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { PATTERN_NAMES } from '../../../test-utils/placeManyPage';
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

const PRESSED = 'aria-pressed';
const STROKE = { from: { x: 20, y: 100 }, to: { x: 20, y: 190 } } as const;

const SCREENS = [
  ['a desktop screen', () => undefined],
  ['a touch screen', () => stubTouchScreen()]
] as const;

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

const TOOLS = { select: 'select', brush: 'brush' } as const;

type Tool = (typeof TOOLS)[keyof typeof TOOLS];

function pressedTools(): readonly Tool[] {
  return Object.values(TOOLS).filter(
    (tool) => namedButton(TOOL_NAMES[tool]).getAttribute(PRESSED) === 'true'
  );
}

async function chooseBasil(user: User): Promise<void> {
  await showCatalog(user);
  await user.click(namedButton('Sembrar Albahaca'));
}

function drawStroke(): void {
  press(STROKE.from);
  moveTo(STROKE.to);
  release(STROKE.to);
}

function offersSaving(): boolean {
  return screen
    .queryAllByRole('button', { name: /^Guardar/ })
    .some((button) => !isInactive(button));
}

beforeEach(stubLayoutPage);

afterEach(restoreLayoutPage);

describe.each(SCREENS)('LocationLayoutPage - patterns on %s', (_name, stub) => {
  beforeEach(stub);

  it('takes the brush with the last pattern when a plant is chosen', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);
    await startPlacing(user);
    await user.click(namedButton(PATTERN_NAMES.doubleRow));
    await finishPlacing(user);
    await restSowingTool(user);

    await chooseBasil(user);
    await startPlacing(user);

    expect(namedButton(PATTERN_NAMES.doubleRow)).toHaveAttribute(
      PRESSED,
      'true'
    );
  });
});

describe('LocationLayoutPage - tool on a desktop screen', () => {
  it('starts with the select tool', async () => {
    await openInteractionPage();

    expect(pressedTools()).toEqual([TOOLS.select]);
  });

  it('starts again with the select tool after leaving with the brush', async () => {
    const { user } = await openInteractionPage();
    await chooseBrush(user);
    expect(pressedTools()).toEqual([TOOLS.brush]);

    await goToMode(user, MODE_NAMES.read);
    await goToMode(user, MODE_NAMES.plants);

    expect(pressedTools()).toEqual([TOOLS.select]);
  });

  it('places nothing after the select tool releases the plant', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);

    await user.click(namedButton(TOOL_NAMES.select));
    drawStroke();
    expect(offersSaving()).toBe(false);

    await chooseBrush(user);
    drawStroke();
    expect(offersSaving()).toBe(false);
  });

  it('goes back to the select tool when Escape releases the plant', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);

    await user.keyboard('{Escape}');

    expect(pressedTools()).toEqual([TOOLS.select]);
  });

  it('goes back to the select tool when the only marked crop is unmarked', async () => {
    const { user } = await openInteractionPage();
    await showUnplacedCrops(user);
    await user.click(namedButton('Seleccionar Albahaca'));
    expect(pressedTools()).toEqual([TOOLS.brush]);

    await user.click(namedButton('Seleccionar Albahaca'));

    expect(pressedTools()).toEqual([TOOLS.select]);
  });
});

describe('LocationLayoutPage - touch screen', () => {
  beforeEach(() => stubTouchScreen());

  it('offers no tools, as choosing a plant is enough', async () => {
    const { user } = await openInteractionPage();

    expect(
      screen.queryByRole('button', { name: TOOL_NAMES.select })
    ).toBeNull();
    expect(screen.queryByRole('button', { name: TOOL_NAMES.brush })).toBeNull();

    await chooseBasil(user);
    await startPlacing(user);
    drawStroke();

    expect(namedButton('Deshacer')).toBeEnabled();
  });

  it('places nothing after the plant is released', async () => {
    const { user } = await openInteractionPage();
    await chooseBasil(user);
    await startPlacing(user);
    await finishPlacing(user);

    drawStroke();

    expect(offersSaving()).toBe(false);
  });
});
