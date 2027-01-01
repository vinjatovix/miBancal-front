import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  copyBed,
  createBed,
  getBedForEdit,
  type BedCopiesWithMeta
} from '../../../../src/services/beds.service';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { bodyOf } from '../../../../src/shared/utils/bedDuplication/placementProbe';
import { footprintsOverlap } from '../../../../src/shared/utils/bedShape/footprintOverlap';
import type {
  LayoutCrop,
  LocationLayoutResponse
} from '../../../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  BED_COPY_CONFLICT_ERRORS,
  buildCopiedBeds
} from '../../../fixtures/beds/bedDuplication';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildUnknownShape } from '../../../fixtures/beds/buildBedShape';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn(),
  updateLocationLayout: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  copyBed: vi.fn(),
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../../../src/services/plantInstances.service')
    >()),
    batchPlacePlantInstances: vi.fn()
  })
);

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
const mockedUpdateLayout = vi.mocked(updateLocationLayout);
const mockedCopyBed = vi.mocked(copyBed);
const mockedCreateBed = vi.mocked(createBed);
const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);
const mockedGetBedForEdit = vi.mocked(getBedForEdit);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const SOURCE_NAME = /Bancal Tomates 1/;

function sentCopyIds(): readonly string[] {
  return mockedCopyBed.mock.calls.flatMap(([, request]) =>
    request.copies.map((copy) => copy.id)
  );
}

function layoutWithCopies(
  base: LocationLayoutResponse
): LocationLayoutResponse {
  return {
    ...base,
    placedBeds: [
      ...base.placedBeds,
      ...sentCopyIds().map((id, index) =>
        buildPlacedBed({
          id,
          name: `Bancal Tomates 1 ${index + 2}`,
          position: { x: 1300, y: 50 + index * 10 },
          rotation: 0,
          width: 1,
          height: 1
        })
      )
    ]
  };
}

function serveLayout(crops: readonly LayoutCrop[] = []) {
  const base = buildLocationLayout({
    placedBeds: [buildPlacedBed({ crops })]
  });
  mockedGetLayout.mockImplementation(async () =>
    mockedCopyBed.mock.calls.length === 0
      ? { layout: base, etag: '"1"' }
      : { layout: layoutWithCopies(base), etag: '"2"' }
  );
}

function selectBed(name: RegExp) {
  const bed = screen.getByRole('button', { name });
  fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });
  fireEvent.pointerUp(bed, { pointerId: 1, clientX: 0, clientY: 0 });
}

const BED_MENU = /^Acciones del bancal/;

async function findBedAction(
  user: ReturnType<typeof userEvent.setup>,
  name: string | RegExp
): Promise<HTMLElement> {
  await user.click(await screen.findByRole('button', { name: BED_MENU }));
  return screen.findByRole('menuitem', { name });
}

async function clickBedAction(
  user: ReturnType<typeof userEvent.setup>,
  name: string | RegExp
): Promise<void> {
  await user.click(await findBedAction(user, name));
}

async function enterPositionMode() {
  const user = userEvent.setup();
  renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE,
    initialToken: VALID_TEST_TOKEN
  });
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.position })
  );
  return user;
}

async function openDuplicationDialog() {
  const user = await enterPositionMode();
  await screen.findByRole('button', { name: SOURCE_NAME });
  selectBed(SOURCE_NAME);
  await clickBedAction(user, /Duplicar bancal/);
  const dialog = await screen.findByRole('dialog', {
    name: 'Duplicar «Bancal Tomates 1»'
  });
  return { user, dialog };
}

async function typeCopies(
  user: ReturnType<typeof userEvent.setup>,
  dialog: HTMLElement,
  copies: string
) {
  const field = within(dialog).getByLabelText('Número de copias');
  await user.clear(field);
  await user.type(field, copies);
}

beforeEach(() => {
  vi.clearAllMocks();
  serveLayout();
  mockedGetBedForEdit.mockImplementation(async (id) => ({
    bed: buildBed({ id, plantInstances: [] }),
    etag: '"bed"'
  }));
  mockedCopyBed.mockImplementation(async (_bedId, request) => ({
    beds: buildCopiedBeds(request.copies.map((copy) => copy.id)),
    etag: '"2"'
  }));
  mockedUpdateLayout.mockResolvedValue({
    layout: buildLocationLayout(),
    etag: '"3"'
  });
});

describe('bed duplication from the layout', () => {
  it('duplicates the selected bed in a single call and keeps it selected', async () => {
    const { user, dialog } = await openDuplicationDialog();
    await typeCopies(user, dialog, '3');

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(
      await screen.findByText('Se han creado 3 copias de «Bancal Tomates 1».')
    ).toBeInTheDocument();
    expect(mockedCopyBed).toHaveBeenCalledTimes(1);
    const [, request] = mockedCopyBed.mock.calls[0]!;
    expect(request.includeCrops).toBe(false);
    expect(request.copies).toHaveLength(3);
    expect(mockedCreateBed).not.toHaveBeenCalled();
    expect(mockedUpdateLayout).not.toHaveBeenCalled();
    expect(mockedBatchPlace).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
    expect(
      screen.getByRole('button', {
        name: 'Acciones del bancal Bancal Tomates 1'
      })
    ).toBeInTheDocument();
  });

  it('asks the server to copy the living crops', async () => {
    serveLayout([buildLayoutCrop()]);
    const { user, dialog } = await openDuplicationDialog();

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(
      await screen.findByText(
        'Se ha creado 1 copia de «Bancal Tomates 1» con sus cultivos.'
      )
    ).toBeInTheDocument();
    expect(mockedCopyBed.mock.calls[0]![1].includeCrops).toBe(true);
  });

  it('shows a retryable error inside the dialog without reloading the plan', async () => {
    mockedCopyBed.mockRejectedValueOnce(new ApiError('server', 500));
    const { user, dialog } = await openDuplicationDialog();
    const layoutReads = mockedGetLayout.mock.calls.length;

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'No se han podido crear las copias. No se ha creado ninguna; puedes volver a intentarlo.'
    );
    expect(
      within(dialog).getByRole('button', { name: 'Confirmar' })
    ).toBeEnabled();
    expect(mockedGetLayout).toHaveBeenCalledTimes(layoutReads);
  });

  it('saves a later layout change with the version of the reloaded plan', async () => {
    const { user, dialog } = await openDuplicationDialog();
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );

    await clickBedAction(user, 'Rotar bancal');
    await user.click(
      screen.getAllByRole('button', { name: 'Guardar cambios' })[0]!
    );

    await waitFor(() => expect(mockedUpdateLayout).toHaveBeenCalledTimes(1));
    expect(mockedUpdateLayout.mock.calls[0]![2]).toBe('"2"');
  });

  it('reloads the plan after a conflict and places a new attempt around the bed that took the spot', async () => {
    const source = buildPlacedBed();
    const base = buildLocationLayout({ placedBeds: [source] });
    const blockerAt = (position: { x: number; y: number }) =>
      buildPlacedBed({
        id: '66666666-6666-4666-8666-666666666661',
        name: 'Bancal Nuevo',
        position
      });
    mockedGetLayout.mockImplementation(async () => {
      const [firstCall] = mockedCopyBed.mock.calls;
      if (!firstCall) return { layout: base, etag: '"1"' };
      const blocker = blockerAt(firstCall[1].copies[0]!.position);
      return {
        layout: { ...base, placedBeds: [source, blocker] },
        etag: '"2"'
      };
    });
    mockedCopyBed.mockRejectedValueOnce(
      new ApiError('conflict', 409, BED_COPY_CONFLICT_ERRORS.bedOverlap)
    );
    const { user, dialog } = await openDuplicationDialog();

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(
      await screen.findByText(
        'El plano había cambiado y no se ha creado ninguna copia. Se ha recargado; puedes volver a duplicar.'
      )
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
    await screen.findByRole('button', { name: /Bancal Nuevo/ });
    await clickBedAction(user, /Duplicar bancal/);
    const retryDialog = await screen.findByRole('dialog');
    await user.click(
      within(retryDialog).getByRole('button', { name: 'Confirmar' })
    );

    await waitFor(() => expect(mockedCopyBed).toHaveBeenCalledTimes(2));
    const firstPosition = mockedCopyBed.mock.calls[0]![1].copies[0]!.position;
    const secondPosition = mockedCopyBed.mock.calls[1]![1].copies[0]!.position;
    expect(secondPosition).not.toEqual(firstPosition);
    const blocker = bodyOf(blockerAt(firstPosition));
    const retried = bodyOf({ ...source, position: secondPosition });
    expect(footprintsOverlap(blocker.footprint, retried.footprint)).toBe(false);
  });

  it('disables the action with its reason while the plan has unsaved changes', async () => {
    const user = await enterPositionMode();
    await screen.findByRole('button', { name: SOURCE_NAME });
    selectBed(SOURCE_NAME);
    await clickBedAction(user, 'Rotar bancal');

    const action = await findBedAction(user, /Duplicar bancal/);

    expect(action).toHaveAttribute('aria-disabled', 'true');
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
    const user = await enterPositionMode();
    await screen.findByRole('button', { name: /^Bancal Bancal Poligonal,/ });
    selectBed(/^Bancal Bancal Poligonal,/);

    const action = await findBedAction(user, /Duplicar bancal/);

    expect(action).toHaveAttribute('aria-disabled', 'true');
    expect(action).toHaveAccessibleDescription(
      'La forma de este bancal no se puede duplicar.'
    );
  });

  it('shows the wait and locks the other bed actions while duplicating', async () => {
    let release: () => void = () => undefined;
    mockedCopyBed.mockImplementationOnce(
      (_bedId, request) =>
        new Promise<BedCopiesWithMeta>((resolve) => {
          release = () =>
            resolve({
              beds: buildCopiedBeds(request.copies.map((copy) => copy.id)),
              etag: '"2"'
            });
        })
    );
    const { user, dialog } = await openDuplicationDialog();

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(
      await within(dialog).findByText('Creando las copias…')
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: BED_MENU, hidden: true })
    );
    for (const name of ['Editar bancal', 'Eliminar bancal']) {
      expect(
        screen.getByRole('menuitem', { name, hidden: true })
      ).toHaveAttribute('aria-disabled', 'true');
    }

    release();
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
  });
});
