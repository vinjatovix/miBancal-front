import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { expectNoAxeViolations } from '../../../test-utils/axe';
import { stubTouchScreen } from '../../../test-utils/cropDetailsPage';
import {
  chooseInMoreMenu,
  goToMode,
  MORE_MENU,
  namedButton,
  openMoreMenu,
  restoreLayoutPage,
  showUnplacedCrops,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  drawStroke,
  FULL_STROKE,
  markedCount,
  markUnplaced,
  openGarden,
  PARTIAL_STROKE,
  PATTERN_NAMES,
  startPlacing,
  undoButton,
  type BedName
} from '../../../test-utils/placeManyPage';
import { planTransform } from '../../../test-utils/planTransform';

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

const LIST = 'Cultivos sin sitio';
const PLACING = 'Colocar cultivos';
const PATTERNS = 'Brochas de siembra';

type User = Awaited<ReturnType<typeof openGarden>>['user'];

function placingBar(): HTMLElement | null {
  return screen.queryByRole('region', { name: PLACING });
}

function list(): HTMLElement | null {
  return screen.queryByRole('dialog', { name: LIST });
}

function listButton(count: number): HTMLElement {
  return namedButton(`Sin sitio ${count}`);
}

async function openPlacing(count: number, bed: BedName = BED_NAMES.ground) {
  const page = await openGarden();
  await markUnplaced(page, bed, count);
  await startPlacing(page);
  if (bed === BED_NAMES.ground) {
    await page.user.click(namedButton(PATTERN_NAMES.singleRow));
  }
  return page;
}

async function markedInList(user: User): Promise<number> {
  await showUnplacedCrops(user);
  return markedCount();
}

beforeEach(() => {
  stubLayoutPage();
  stubTouchScreen();
});

afterEach(restoreLayoutPage);

describe('LocationLayoutPage - choosing unplaced crops on a touch screen', () => {
  it('places nothing until some crop is marked', async () => {
    const page = await openGarden();
    expect(namedButton('Marca algún cultivo')).toBeDisabled();

    await markUnplaced(page, BED_NAMES.ground, 2);

    expect(namedButton('Colocar 2 en Suelo')).toBeEnabled();
    expect(placingBar()).not.toBeInTheDocument();
  });

  it('forgets the marks and gives the focus back when the list is closed', async () => {
    const page = await openGarden();
    await markUnplaced(page, BED_NAMES.ground, 2);

    await page.user.keyboard('{Escape}');

    expect(list()).not.toBeInTheDocument();
    expect(placingBar()).not.toBeInTheDocument();
    expect(listButton(11)).toHaveFocus();
    expect(await markedInList(page.user)).toBe(0);
  });
});

describe('LocationLayoutPage - focus after closing a list on a touch screen', () => {
  it('moves into the list when it opens', async () => {
    await openGarden();

    expect(list()).toHaveFocus();
  });

  it('is not taken again by the button after changing the mode', async () => {
    const { user } = await openGarden();
    await user.keyboard('{Escape}');
    expect(listButton(11)).toHaveFocus();

    await goToMode(user, MODE_NAMES.read);
    await goToMode(user, MODE_NAMES.plants);

    expect(listButton(11)).not.toHaveFocus();
  });
});

describe('LocationLayoutPage - placing crops on a touch screen', () => {
  it('leaves only the plan and the placing bars, with the bed in view', async () => {
    const page = await openGarden();
    await markUnplaced(page, BED_NAMES.second, 1);
    const before = planTransform();

    await startPlacing(page);

    expect(list()).not.toBeInTheDocument();
    expect(placingBar()).toHaveTextContent('1 cultivo en Arriate');
    expect(screen.getByRole('toolbar', { name: PATTERNS })).toBeVisible();
    expect(
      screen.queryByRole('radio', { name: MODE_NAMES.plants })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('toolbar', { name: 'Acciones del plano' })
    ).not.toBeInTheDocument();
    await waitFor(() => expect(planTransform()).not.toBe(before));
  });

  it('cancels before the first crop without leaving marks', async () => {
    const { user } = await openPlacing(2);

    await user.click(namedButton('Cancelar'));

    expect(placingBar()).not.toBeInTheDocument();
    expect(listButton(11)).toHaveFocus();
    expect(await markedInList(user)).toBe(0);
  });

  it('keeps what is placed when it is ended before the last crop', async () => {
    const { user } = await openPlacing(6);
    drawStroke(PARTIAL_STROKE);
    expect(placingBar()).toHaveTextContent('Faltan 3 en Suelo');

    await user.click(namedButton('Listo'));

    expect(placingBar()).not.toBeInTheDocument();
    expect(listButton(8)).toBeVisible();
    expect(namedButton('Guardar 3')).toBeEnabled();
  });

  it('goes back to the start when the only stroke is undone', async () => {
    const { user } = await openPlacing(6);
    expect(undoButton()).toBeDisabled();
    drawStroke(PARTIAL_STROKE);

    await user.click(undoButton());

    expect(placingBar()).toHaveTextContent('6 cultivos en Suelo');
    expect(namedButton('Cancelar')).toBeVisible();
    expect(undoButton()).toBeDisabled();
  });

  it('ends by itself after the last crop', async () => {
    await openPlacing(2);

    drawStroke(FULL_STROKE);

    await waitFor(() => expect(placingBar()).not.toBeInTheDocument());
    expect(listButton(9)).toBeVisible();
    expect(namedButton('Guardar 2')).toBeEnabled();
  });

  it('has no patterns on a seedbed', async () => {
    await openPlacing(1, BED_NAMES.seedbed);

    expect(placingBar()).toHaveTextContent('en Semillero');
    expect(
      screen.queryByRole('toolbar', { name: PATTERNS })
    ).not.toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    await openPlacing(2);

    const bar = placingBar();
    expect(bar).toBeVisible();

    await expectNoAxeViolations(
      bar?.closest('.location-layout-page__view-panel') as HTMLElement
    );
  });
});

describe('LocationLayoutPage - more options on a touch screen', () => {
  it('discards the changes from the menu, only when there are some', async () => {
    const { user } = await openPlacing(2);
    await user.click(namedButton('Cancelar'));
    await openMoreMenu(user);
    expect(
      screen.queryByRole('menuitem', { name: 'Descartar cambios' })
    ).not.toBeInTheDocument();
    await user.keyboard('{Escape}');

    await markUnplaced({ user }, BED_NAMES.ground, 2);
    await startPlacing({ user });
    drawStroke(FULL_STROKE);
    await chooseInMoreMenu(user, 'Descartar cambios');
    await user.click(await screen.findByRole('button', { name: 'Descartar' }));

    expect(listButton(11)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /^Guardar/ })
    ).not.toBeInTheDocument();
  });

  it('gives the focus back to the menu after closing the layers', async () => {
    const { user } = await openGarden();
    await user.keyboard('{Escape}');
    await chooseInMoreMenu(user, 'Capas');
    expect(
      screen.getByRole('dialog', { name: 'Capas visibles' })
    ).toBeVisible();

    await user.keyboard('{Escape}');

    expect(namedButton(MORE_MENU)).toHaveFocus();
  });
});
