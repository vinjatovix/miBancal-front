import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  createBed,
  getBedForEdit,
  getBedList
} from '../../../../src/services/beds.service';
import {
  getLocationLayout,
  updateBedsLayout
} from '../../../../src/services/locations.service';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildUnknownShape } from '../../../fixtures/beds/buildBedShape';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn(),
  updateBedsLayout: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(new Map()),
  getPlantList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 0 }
  })
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLayout = vi.mocked(getLocationLayout);
const mockedUpdateLayout = vi.mocked(updateBedsLayout);
const mockedCreateBed = vi.mocked(createBed);
const mockedGetBedForEdit = vi.mocked(getBedForEdit);
const mockedGetBedList = vi.mocked(getBedList);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';

function selectBed(name: RegExp) {
  const bed = screen.getByRole('button', { name });
  fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });
}

async function enterPositionMode() {
  const user = userEvent.setup();
  renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE,
    initialToken: VALID_TEST_TOKEN
  });
  await user.click(await screen.findByRole('radio', { name: 'Colocar' }));
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  const layout = buildLocationLayout();
  mockedGetLayout.mockResolvedValue({ layout, etag: '"1"' });
  mockedGetBedForEdit.mockResolvedValue({
    bed: buildBed({ id: layout.placedBeds[0]!.id, plantInstances: [] }),
    etag: '"bed"'
  });
  mockedGetBedList.mockResolvedValue([buildBed({ name: 'Bancal Tomates 1' })]);
  mockedCreateBed.mockImplementation(async (input) => ({
    bed: buildBed({ id: input.id, name: input.name }),
    etag: '"1"'
  }));
  mockedUpdateLayout.mockResolvedValue({ etag: '"2"' });
});

describe('bed duplication from the layout', () => {
  it('duplicates the selected bed through the dialog', async () => {
    const user = await enterPositionMode();
    await screen.findByRole('button', { name: /Bancal Tomates 1/ });
    selectBed(/Bancal Tomates 1/);

    await user.click(
      await screen.findByRole('button', { name: /Duplicar bancal/ })
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Duplicar «Bancal Tomates 1»'
    });
    const confirm = within(dialog).getByRole('button', { name: 'Confirmar' });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);

    await waitFor(() => expect(mockedCreateBed).toHaveBeenCalledTimes(1));
    expect(mockedCreateBed.mock.calls[0]![0].name).toBe('Bancal Tomates 1 2');
    await waitFor(() => expect(mockedUpdateLayout).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText('Se ha creado 1 copia de «Bancal Tomates 1».')
    ).toBeInTheDocument();
  });

  it('disables the action with its reason while the plan has unsaved changes', async () => {
    const user = await enterPositionMode();
    await screen.findByRole('button', { name: /Bancal Tomates 1/ });
    selectBed(/Bancal Tomates 1/);
    await user.click(
      await screen.findByRole('button', { name: 'Rotar bancal' })
    );

    const action = await screen.findByRole('button', {
      name: /Duplicar bancal/
    });

    expect(action).toBeDisabled();
    expect(action).toHaveAccessibleDescription(
      'Guarda o descarta los cambios del plano antes de duplicar.'
    );
  });

  it('disables the action for beds with an unknown shape', async () => {
    mockedGetLayout.mockResolvedValue({
      layout: buildLocationLayout({
        placedBeds: [
          buildPlacedBed({
            name: 'Bancal Poligonal',
            shape: buildUnknownShape()
          })
        ],
        unplacedBeds: []
      }),
      etag: '"1"'
    });
    await enterPositionMode();
    await screen.findByRole('button', { name: /Bancal Poligonal/ });
    selectBed(/Bancal Poligonal/);

    const action = await screen.findByRole('button', {
      name: /Duplicar bancal/
    });

    expect(action).toBeDisabled();
    expect(action).toHaveAccessibleDescription(
      'La forma de este bancal no se puede duplicar.'
    );
  });

  it('shows the progress and locks the other bed actions while duplicating', async () => {
    let release: () => void = () => undefined;
    mockedCreateBed.mockImplementationOnce(
      (input) =>
        new Promise((resolve) => {
          release = () =>
            resolve({ bed: buildBed({ id: input.id }), etag: '"1"' });
        })
    );
    const user = await enterPositionMode();
    await screen.findByRole('button', { name: /Bancal Tomates 1/ });
    selectBed(/Bancal Tomates 1/);
    await user.click(
      await screen.findByRole('button', { name: /Duplicar bancal/ })
    );
    const dialog = await screen.findByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Confirmar' });
    await waitFor(() => expect(confirm).toBeEnabled());
    await user.click(confirm);

    expect(
      await screen.findByText('Creando copia 1 de 1…')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Editar bancal' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Eliminar bancal' })
    ).toBeDisabled();

    release();
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
  });
});
