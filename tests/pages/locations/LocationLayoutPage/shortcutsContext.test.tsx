import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAnomalyOutlook } from '../../../../src/services/locations.service';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  isDialogOpen,
  planMarkup,
  pressKey
} from '../../../test-utils/layoutOutcome';
import { planTransform } from '../../../test-utils/planTransform';
import {
  loadedCardDay,
  openGardenWithCrops,
  selectCrops
} from '../../../test-utils/cropDetailsPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return {
    ...mocks.buildLocationsServiceMock(),
    getAnomalyOutlook: vi.fn(),
    getLocationForEdit: vi.fn(async (id: string) => ({
      location: buildLocation({ id }),
      etag: '"1"'
    }))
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

vi.mock('../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn(() => new Promise(() => undefined)),
  getWeatherHistory: vi.fn(() => new Promise(() => undefined))
}));

beforeEach(() => {
  vi.mocked(getAnomalyOutlook).mockReturnValue(new Promise(() => undefined));
});

const OUTLOOK_TAB = 'Plagas y enfermedades';
const POSITION = { mode: MODE_NAMES.position };
const NEW_KEYS: readonly (readonly [string, KeyboardEventInit?])[] = [
  ['+'],
  ['-'],
  ['l'],
  ['F', { shiftKey: true }],
  ['x'],
  ['a'],
  ['g'],
  ['h']
];

function snapStates(): readonly (string | null)[] {
  return ['Ajustar a la rejilla', 'Alinear con los bancales vecinos'].map(
    (name) => screen.getByRole('switch', { name }).getAttribute('aria-checked')
  );
}

function openPanels(): number {
  return document.querySelectorAll('[aria-modal="true"], [role="menu"]').length;
}

describe('LocationLayoutPage - when the shortcuts apply', () => {
  it('shows the pests of the selected bed on P while reading', async () => {
    await openInteractionPage({ mode: MODE_NAMES.read });

    pressKey('p');

    expect(
      await screen.findByRole('tab', { name: OUTLOOK_TAB, selected: true })
    ).toBeVisible();
  });

  it.each(['Clima', OUTLOOK_TAB])(
    'deletes nothing on Delete in the %s tab',
    async (tab) => {
      const { user } = await openInteractionPage(POSITION);
      await user.click(screen.getByRole('tab', { name: tab }));

      expect(pressKey('Delete')).toBe(true);

      expect(document.querySelector('[aria-modal="true"]')).toBeNull();
      await user.click(screen.getByRole('tab', { name: 'Plano' }));
      pressKey('Delete');
      await waitFor(() =>
        expect(isDialogOpen(/^¿Eliminar el bancal\?.*Suelo/)).toBe(true)
      );
    }
  );

  it.each(['Clima', OUTLOOK_TAB])(
    'leaves the view, the snaps and the panels alone in the %s tab',
    async (tab) => {
      const { user } = await openInteractionPage(POSITION);
      const view = planTransform();
      const snaps = snapStates();
      await user.click(screen.getByRole('tab', { name: tab }));

      NEW_KEYS.forEach(([key, init]) => expect(pressKey(key, init)).toBe(true));

      expect(openPanels()).toBe(0);
      await user.click(screen.getByRole('tab', { name: 'Plano' }));
      expect(namedButton('Pantalla completa')).toBeInTheDocument();
      expect(planTransform()).toBe(view);
      expect(snapStates()).toEqual(snaps);
    }
  );

  it('leaves the view, the snaps and the panels alone behind a dialog', async () => {
    const { user } = await openInteractionPage(POSITION);
    const view = planTransform();
    const snaps = snapStates();
    await user.click(namedButton('Atajos de teclado'));

    NEW_KEYS.forEach(([key, init]) => expect(pressKey(key, init)).toBe(true));

    expect(openPanels()).toBe(1);
    expect(namedButton('Pantalla completa')).toBeInTheDocument();
    expect(planTransform()).toBe(view);
    expect(snapStates()).toEqual(snaps);
  });

  it('switches no snap and opens no layers from the «Añadir» menu', async () => {
    const { user } = await openInteractionPage(POSITION);
    const snaps = snapStates();
    await user.click(namedButton('Añadir'));
    expect(screen.getByRole('menu')).toContainElement(
      document.activeElement as HTMLElement
    );

    await user.keyboard('gl');

    expect(snapStates()).toEqual(snaps);
    expect(openPanels()).toBe(1);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('leaves the letters to the catalog search', async () => {
    const { user } = await openInteractionPage();
    const before = planMarkup();
    const search = screen.getByRole('searchbox');

    await user.type(search, 'dbvtr1');
    pressKey('Delete', {}, search);

    expect(search).toHaveValue('dbvtr1');
    expect(planMarkup()).toBe(before);
    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(savePlantingButton()).toBeDisabled();
  });

  it('leaves the letters to a field of the selected crop', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, 'Pimiento');
    await loadedCardDay();
    const before = planMarkup();
    const notes = screen.getByRole('textbox', { name: 'Notas' });

    await page.user.clear(notes);
    await page.user.type(notes, 'dbvtr1');
    pressKey('Delete', {}, notes);

    expect(notes).toHaveValue('dbvtr1');
    expect(planMarkup()).toBe(before);
    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('ignores the letters behind a modal dialog', async () => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton('Atajos de teclado'));
    const before = planMarkup();

    ['r', 'u', '1', 'Delete'].forEach((key) =>
      expect(pressKey(key)).toBe(true)
    );

    expect(planMarkup()).toBe(before);
    expect(
      screen.getByRole('radio', { name: MODE_NAMES.position })
    ).toBeChecked();
  });

  it.each(Object.values(MODE_NAMES))(
    'leaves reload, search and tab keys to the browser in %s',
    async (mode) => {
      await openInteractionPage({ mode });

      ['r', 'f', '1'].forEach((key) => {
        expect(pressKey(key, { ctrlKey: true })).toBe(true);
        expect(pressKey(key, { metaKey: true })).toBe(true);
      });

      expect(screen.getByRole('radio', { name: mode })).toBeChecked();
    }
  );
});
