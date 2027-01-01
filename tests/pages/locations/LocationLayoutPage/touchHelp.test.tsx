import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { expectNoAxeViolations } from '../../../test-utils/axe';
import { emulateMobile } from '../../../test-utils/emulateMobile';
import {
  finishPlacing,
  namedButton,
  openInteractionPage,
  PLACING_BAR,
  restoreLayoutPage,
  showCatalog,
  startPlacing,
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

const HELP = 'Qué significa cada icono';

const MODES_SHOWN = ['Ver', 'Bancales', 'Cultivos'] as const;
const PATTERNS_SHOWN = [
  'Individual',
  'Hilera simple',
  'Doble hilera',
  'Tresbolillo (triangular)'
] as const;
const MORE = 'Opciones del plano';
const FULLSCREEN = 'Pantalla completa';

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

async function openHelp(user: User): Promise<HTMLElement> {
  await user.click(namedButton(HELP));
  return screen.getByRole('dialog', { name: HELP });
}

async function startSowing(): Promise<User> {
  const { user } = await openInteractionPage();
  await showCatalog(user);
  await user.click(namedButton('Sembrar Albahaca'));
  await startPlacing(user);
  return user;
}

function explainedIcons(sheet: HTMLElement): readonly (string | null)[] {
  return within(sheet)
    .getAllByRole('listitem')
    .map((item) => item.querySelector('strong')?.textContent ?? null);
}

beforeEach(stubLayoutPage);

afterEach(() => {
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

describe('LocationLayoutPage - help with the icons on a mobile', () => {
  beforeEach(() => emulateMobile());

  it.each([
    { mode: MODE_NAMES.read, others: ['Añadir', MORE] },
    { mode: MODE_NAMES.position, others: ['Añadir', MORE] },
    { mode: MODE_NAMES.plants, others: [MORE] }
  ])(
    'explains only the icons on screen in «$mode»',
    async ({ mode, others }) => {
      const { user } = await openInteractionPage({ mode });

      const sheet = await openHelp(user);

      expect(explainedIcons(sheet)).toEqual([...MODES_SHOWN, ...others]);
      await expectNoAxeViolations(sheet);
    }
  );

  it('explains the brushes while placing, and goes on placing', async () => {
    const user = await startSowing();

    const sheet = await openHelp(user);

    expect(explainedIcons(sheet)).toEqual([
      ...PATTERNS_SHOWN,
      'Deshacer',
      FULLSCREEN
    ]);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('region', { name: PLACING_BAR })).toBeVisible();
    expect(namedButton(HELP)).toHaveFocus();
  });

  it('explains undoing once there are changes', async () => {
    const user = await startSowing();
    await user.click(namedButton('Individual'));
    tapAt({ x: 20, y: 40 });
    await finishPlacing(user);

    const sheet = await openHelp(user);

    expect(explainedIcons(sheet)).toEqual([...MODES_SHOWN, 'Deshacer', MORE]);
  });

  it('gives the focus back to its button when it is closed', async () => {
    const { user } = await openInteractionPage();
    await openHelp(user);

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(namedButton(HELP)).toHaveFocus();
  });
});

it('has no button for the icons on a desktop', async () => {
  await openInteractionPage();

  expect(screen.queryByRole('button', { name: HELP })).toBeNull();
});
