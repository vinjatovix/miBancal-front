import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAllPlantInstancesByBeds } from '../../../../src/services/plantInstances.service';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  clickCrops,
  cropNode,
  openGardenWithCrops,
  selectCrops,
  stubTouchScreen,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  isInactive,
  namedButton,
  openInteractionPage,
  openSelectionSheet,
  restoreLayoutPage,
  SELECTION_BAR,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import {
  dragGroundBed,
  POSITION_GARDEN
} from '../../../test-utils/planChangeWays';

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

const RETIRE = 'Retirar del bancal (fin de ciclo)';

function bar(): HTMLElement {
  return screen.getByRole('toolbar', { name: SELECTION_BAR });
}

function querySheet(): HTMLElement | null {
  return screen.queryByRole('dialog', { name: SELECTION_BAR });
}

async function openWithTomato() {
  const page = await openGardenWithCrops();
  await selectCrops(page, TOMATO_NAME);
  return page;
}

async function openWithBed() {
  vi.mocked(getAllPlantInstancesByBeds).mockResolvedValue({ data: [] });
  const page = await openInteractionPage({
    mode: MODE_NAMES.position,
    layout: POSITION_GARDEN
  });
  dragGroundBed();
  return page;
}

describe('LocationLayoutPage - selection on a touch screen', () => {
  beforeEach(() => {
    stubLayoutPage();
    stubTouchScreen();
  });

  afterEach(restoreLayoutPage);

  it('shows the main actions of a crop and leaves the rest for later', async () => {
    const { user } = await openWithTomato();

    expect(
      within(bar())
        .getAllByRole('button')
        .map(
          (button) => button.getAttribute('aria-label') ?? button.textContent
        )
    ).toEqual([
      '1 cultivo Ver datos',
      'Limpiar selección',
      'Trasplantar',
      RETIRE,
      'Más'
    ]);

    const sheet = await openSelectionSheet(user);
    expect(
      within(sheet)
        .getAllByRole('button')
        .map(({ textContent }) => textContent)
    ).toEqual([
      'Crear recordatorio',
      'Duplicar seleccionadas',
      'Eliminar seleccionadas'
    ]);
    expect(within(sheet).getByRole('combobox')).toBeEnabled();
  });

  it('gives the bar back to the catalog when nothing is selected', async () => {
    const { user } = await openWithTomato();
    expect(
      screen.queryByRole('button', { name: 'Catálogo' })
    ).not.toBeInTheDocument();

    await user.click(namedButton('Limpiar selección'));

    expect(namedButton('Catálogo')).toBeVisible();
    expect(
      screen.queryByRole('toolbar', { name: SELECTION_BAR })
    ).not.toBeInTheDocument();
  });

  it('says why a crop cannot be transplanted', async () => {
    const { user } = await openWithTomato();
    await openSelectionSheet(user);
    await user.click(namedButton('Duplicar seleccionadas'));

    const sheet = await openSelectionSheet(user);
    const transplant = within(sheet).getByRole('button', {
      name: 'Trasplantar'
    });

    expect(isInactive(transplant)).toBe(true);
    const reason = document.getElementById(
      transplant.getAttribute('aria-describedby') ?? ''
    );
    expect(reason).toBeVisible();
    expect(reason).not.toBeEmptyDOMElement();
  });

  it('does not open by itself with the next selection', async () => {
    const { user } = await openWithTomato();
    await openSelectionSheet(user);

    await user.click(namedButton('Eliminar seleccionadas'));
    expect(querySheet()).not.toBeInTheDocument();
    clickCrops('Pimiento');

    expect(cropNode('Pimiento')).toHaveAttribute('aria-pressed', 'true');
    expect(querySheet()).not.toBeInTheDocument();
  });

  it('returns the focus to the button when the actions are dismissed', async () => {
    const { user } = await openWithTomato();
    await openSelectionSheet(user);

    await user.keyboard('{Escape}');

    expect(namedButton('Más')).toHaveFocus();
  });

  it('moves the focus to the question of an action and back', async () => {
    const { user } = await openWithBed();
    await openSelectionSheet(user);

    await user.click(namedButton('Eliminar bancal'));
    const question = await screen.findByRole('alertdialog');
    await waitFor(() =>
      expect(question).toContainElement(document.activeElement as HTMLElement)
    );
    await user.click(
      within(question).getByRole('button', { name: 'Cancelar' })
    );

    await waitFor(() => expect(namedButton('Más')).toHaveFocus());
  });

  it('shows the plants of the chosen bed in its bar and highlights one', async () => {
    const { user } = await openInteractionPage({ mode: MODE_NAMES.read });
    const plants = () =>
      within(bar()).getAllByRole('button', { name: /^Resaltar / });
    const plantName = /^Resaltar (.+): (.+)$/.exec(
      plants()[0].getAttribute('aria-label') ?? ''
    );

    await user.click(plants()[0]);

    expect(plants()[0]).toHaveAttribute('aria-pressed', 'true');
    expect(bar()).toHaveTextContent(`${plantName?.[1]}: ${plantName?.[2]}`);
    expect(
      screen.queryByRole('region', { name: /^Plantas de / })
    ).not.toBeInTheDocument();

    await user.click(plants()[0]);

    expect(plants()[0]).toHaveAttribute('aria-pressed', 'false');
  });

  it('leaves the plants out of the bar while moving beds', async () => {
    await openWithBed();

    expect(
      within(bar()).queryByRole('button', { name: /^Resaltar / })
    ).not.toBeInTheDocument();
  });

  it('keeps undoing and saving at hand with a moved bed', async () => {
    const { user } = await openWithBed();

    expect(
      within(bar()).getByRole('button', { name: 'Guardar' })
    ).toBeEnabled();
    await user.click(within(bar()).getByRole('button', { name: 'Deshacer' }));

    expect(
      screen.queryByRole('button', { name: 'Guardar' })
    ).not.toBeInTheDocument();
  });
});
