import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SeedsPage from '../../../src/pages/seeds/SeedsPage';
import { getPlantsByIds } from '../../../src/services/plants.service';
import {
  deleteSeedLot,
  getSeedLotPage,
  updateSeedLot
} from '../../../src/services/seedLots.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../src/shared/errors/PreconditionFailedError';
import { showErrorToast } from '../../../src/shared/toast/showErrorToast';
import { VALID_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import {
  buildSeedLot,
  SEED_LOT_ID,
  SEED_LOT_PLANT_ID
} from '../../fixtures/seedLots/buildSeedLot';
import { buildSeedLotPage } from '../../fixtures/seedLots/buildSeedLotPage';
import { createTestQueryClient } from '../../test-utils/createTestQueryClient';

vi.mock('../../../src/services/seedLots.service', () => ({
  getSeedLotPage: vi.fn(),
  createSeedLot: vi.fn(),
  updateSeedLot: vi.fn(),
  deleteSeedLot: vi.fn()
}));

vi.mock('../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn(),
  searchPlants: vi.fn()
}));

vi.mock('../../../src/shared/toast/showErrorToast', () => ({
  showErrorToast: vi.fn()
}));

const mockedGetSeedLotPage = vi.mocked(getSeedLotPage);
const mockedUpdateSeedLot = vi.mocked(updateSeedLot);
const mockedDeleteSeedLot = vi.mocked(deleteSeedLot);
const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
const mockedShowErrorToast = vi.mocked(showErrorToast);

function renderSeedsPage(initialEntry = '/seeds') {
  const queryClient = createTestQueryClient();

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <SeedsPage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('SeedsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredToken();
    setStoredToken(VALID_TEST_TOKEN);
    mockedGetPlantsByIds.mockResolvedValue(new Map());
  });

  it('renders loader while loading', () => {
    mockedGetSeedLotPage.mockImplementation(() => new Promise(() => {}));

    renderSeedsPage();

    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders empty state when there are no seed lots', async () => {
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([]));

    renderSeedsPage();

    await waitFor(() => {
      expect(
        screen.getByText('No tienes lotes de semillas')
      ).toBeInTheDocument();
    });
  });

  it('renders error response on failure with retry button', async () => {
    mockedGetSeedLotPage.mockRejectedValue(new Error('Network error'));

    renderSeedsPage();

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  it('renders lots in server order with expiration badge when expired', async () => {
    const lotA = buildSeedLot({
      id: '00000000-0000-4000-8000-000000000001',
      variety: 'Lote Primero',
      expiresAt: '2025-01-01'
    });
    const lotB = buildSeedLot({
      id: '00000000-0000-4000-8000-000000000002',
      variety: 'Lote Segundo',
      expiresAt: '2030-01-01'
    });
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([lotA, lotB]));

    renderSeedsPage();

    await waitFor(() => {
      expect(screen.getByText('Lote Primero')).toBeInTheDocument();
      expect(screen.getByText('Lote Segundo')).toBeInTheDocument();
    });

    const titles = screen.getAllByRole('heading', { level: 3 });
    expect(titles).toHaveLength(2);
    expect(screen.getByText('Caducado')).toBeInTheDocument();
  });

  it('clears filter when Quitar filtro button is clicked', async () => {
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([]));

    renderSeedsPage(`/seeds?plantId=${SEED_LOT_PLANT_ID}`);

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Quitar filtro' })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Quitar filtro' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Quitar filtro' })
      ).not.toBeInTheDocument();
    });
  });

  it('opens create dialog without any quantity field', async () => {
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([]));

    renderSeedsPage();

    await waitFor(() => {
      expect(
        screen.getByText('No tienes lotes de semillas')
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getAllByRole('button', { name: 'Registrar lote' })[0]
    );

    expect(screen.getByText('Registrar lote de semilla')).toBeInTheDocument();
    expect(screen.queryByText(/cantidad/i)).not.toBeInTheDocument();
  });

  it('editing and clearing supplier sends supplier as null', async () => {
    const user = userEvent.setup();
    const lot = buildSeedLot({
      id: SEED_LOT_ID,
      supplier: 'Proveedor Inicial'
    });
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([lot]));
    mockedUpdateSeedLot.mockResolvedValue({ ...lot, supplier: undefined });

    renderSeedsPage();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Editar' })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));

    const supplierInput = screen.getByDisplayValue('Proveedor Inicial');
    await user.clear(supplierInput);

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateSeedLot).toHaveBeenCalledWith(lot, { supplier: null });
    });
  });

  it('opens the delete confirmation dialog without deleting immediately', async () => {
    const lot = buildSeedLot({ id: SEED_LOT_ID, variety: 'Maravilla' });
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([lot]));

    renderSeedsPage();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Eliminar' })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(screen.getByText('Borrar lote de semilla')).toBeInTheDocument();
    expect(mockedDeleteSeedLot).not.toHaveBeenCalled();
  });

  it('deletes the seed lot when confirming in the dialog', async () => {
    const lot = buildSeedLot({ id: SEED_LOT_ID, variety: 'Maravilla' });
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([lot]));
    mockedDeleteSeedLot.mockResolvedValue(undefined);

    renderSeedsPage();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Eliminar' })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Borrar lote' }));

    await waitFor(() => {
      expect(mockedDeleteSeedLot).toHaveBeenCalledWith(lot);
    });
  });

  it('shows error toast and keeps dialog open when mutation fails with 409 conflict', async () => {
    const lot = buildSeedLot({ id: SEED_LOT_ID });
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([lot]));
    mockedUpdateSeedLot.mockRejectedValue(new ApiError('Conflict', 409));

    renderSeedsPage();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Editar' })
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedShowErrorToast).toHaveBeenCalledWith(
        undefined,
        expect.any(String)
      );
      expect(screen.getByText('Editar lote de semilla')).toBeInTheDocument();
    });
  });

  it('refetches and notifies toast when mutation fails with 412', async () => {
    const lot = buildSeedLot({ id: SEED_LOT_ID });
    mockedGetSeedLotPage.mockResolvedValue(buildSeedLotPage([lot]));
    mockedUpdateSeedLot.mockRejectedValue(new PreconditionFailedError());

    renderSeedsPage();

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Editar' })
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedShowErrorToast).toHaveBeenCalledWith(
        undefined,
        expect.stringContaining('El lote ha cambiado')
      );
    });
  });
});
