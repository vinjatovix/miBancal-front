import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import BedPdfExportModal from '../../../../../../src/pages/locations/LocationLayoutPage/components/BedPdfExportModal/BedPdfExportModal';
import type { ResolvedBed } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../../../src/types/PlantInstance/plantPlacementTypes';
import { getBedList } from '../../../../../../src/services/beds.service';
import type { Bed } from '../../../../../../src/types/Bed/Bed';
import { toastStore } from '../../../../../../src/shared/toast/toastStore';
import '../../../../../../src/i18n/messages/beds';
import { buildBed } from '../../../../../fixtures/beds/buildBed';
import {
  buildPdfLocationLayout,
  buildResolvedBed,
  buildResolvedGreenhouse
} from '../../../../../fixtures/pdf/buildBedPdfExport';
import { createTestQueryClient } from '../../../../../test-utils/createTestQueryClient';

const exportMock = vi.fn();

vi.mock('../../../../../../src/services/pdf/bedPdfExport.service', () => ({
  exportLocationLayoutToPdf: (...args: unknown[]) => exportMock(...args)
}));

vi.mock('../../../../../../src/shared/auth/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } })
}));

vi.mock('../../../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));

const mockedGetBedList = vi.mocked(getBedList);

const GRID_NAMES = {
  sfg: 'Malla SFG (30 × 30 cm)',
  intermediate: 'Submódulo (15 × 15 cm)',
  decimeters: 'Decímetros (10 × 10 cm)',
  fine: 'Malla fina (5 × 5 cm)'
} as const;

function buildModal(
  isOpen: boolean,
  onClose: () => void = vi.fn(),
  placedBeds: ResolvedBed[] = [buildResolvedBed()]
) {
  return (
    <BedPdfExportModal
      isOpen={isOpen}
      onClose={onClose}
      layout={buildPdfLocationLayout()}
      placedBeds={placedBeds}
      placedGreenhouses={[buildResolvedGreenhouse()]}
      cropsByBed={new Map<string, readonly CropPlacementItem[]>()}
      plantNumbers={new Map()}
      effectiveNorthAngle={0}
      activeGridLayers={{
        sfg: true,
        intermediate: false,
        decimeters: true,
        fine: false
      }}
    />
  );
}

function renderModal(
  onClose: () => void = vi.fn(),
  placedBeds: ResolvedBed[] = [buildResolvedBed()]
) {
  const queryClient = createTestQueryClient();
  return render(buildModal(true, onClose, placedBeds), {
    wrapper: ({ children }: { readonly children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  });
}

async function readyDownload(): Promise<HTMLElement> {
  const download = screen.getByRole('button', { name: /Descargar PDF/ });
  await waitFor(() => expect(download).toBeEnabled());
  return download;
}

describe('BedPdfExportModal', () => {
  beforeEach(() => {
    toastStore.clearToasts();
    mockedGetBedList.mockReset();
    mockedGetBedList.mockResolvedValue([buildBed({ id: 'bed-1', depth: 35 })]);
    exportMock.mockReset();
    exportMock.mockResolvedValue({
      success: true,
      filename: 'huerto-norte.pdf',
      pageCount: 2
    });
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    vi.restoreAllMocks();
  });

  it('renders an accessible dialog with a labelled title', () => {
    renderModal();

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(
      screen.getByRole('heading', { name: 'Exportar ficha técnica a PDF' })
    ).toBeInTheDocument();
  });

  it('preselects the content, the beds and the grids shown in the plan', async () => {
    renderModal();

    const unchecked = screen
      .getAllByRole('checkbox')
      .filter((checkbox) => !(checkbox as HTMLInputElement).checked);
    expect(unchecked).toEqual([
      screen.getByRole('checkbox', { name: GRID_NAMES.intermediate }),
      screen.getByRole('checkbox', { name: GRID_NAMES.fine })
    ]);
    expect(await readyDownload()).toBeEnabled();
  });

  it('exports exactly the grids that are ticked', async () => {
    renderModal();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: GRID_NAMES.sfg }));
    await user.click(screen.getByRole('checkbox', { name: GRID_NAMES.fine }));

    await user.click(await readyDownload());

    await waitFor(() => expect(exportMock).toHaveBeenCalledTimes(1));
    expect(exportMock.mock.calls[0][0].options.gridLayers).toEqual([
      { key: 'decimeters', stepCm: 10 },
      { key: 'fine', stepCm: 5 }
    ]);
  });

  it('waits for the depth of the beds before offering the download', async () => {
    const answer = Promise.withResolvers<readonly Bed[]>();
    mockedGetBedList.mockReturnValue(answer.promise);
    renderModal();
    const user = userEvent.setup();
    const download = screen.getByRole('button', { name: /Descargar PDF/ });
    expect(download).toBeDisabled();

    answer.resolve([buildBed({ id: 'bed-1', depth: 35 })]);
    await waitFor(() => expect(download).toBeEnabled());
    await user.click(download);

    await waitFor(() => expect(exportMock).toHaveBeenCalledTimes(1));
    const [params] = exportMock.mock.calls[0];
    expect(params.bedDepths.get('bed-1')).toBe(35);
    expect(params.placedGreenhouses).toHaveLength(1);
  });

  it('exports without waiting when the device is offline', async () => {
    onlineManager.setOnline(false);
    const onClose = vi.fn();
    renderModal(onClose);
    const user = userEvent.setup();

    await user.click(await readyDownload());

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mockedGetBedList).not.toHaveBeenCalled();
  });

  it('still exports when the depths cannot be read', async () => {
    mockedGetBedList.mockRejectedValue(new Error('offline'));
    const onClose = vi.fn();
    renderModal(onClose);
    const user = userEvent.setup();

    await user.click(await readyDownload());

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(exportMock.mock.calls[0][0].bedDepths.size).toBe(0);
  });

  it('disables download when no content remains selected', async () => {
    renderModal();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole('checkbox', { name: 'Plano general de la ubicación' })
    );
    await user.click(
      screen.getByRole('checkbox', { name: 'Planos individuales de bancales' })
    );
    await user.click(
      screen.getByRole('checkbox', {
        name: 'Lista y resumen de plantas por bancal'
      })
    );

    expect(
      screen.getByRole('button', { name: /Descargar PDF/ })
    ).toBeDisabled();
  });

  it('disables download when the overview is off and no bed is selected', async () => {
    renderModal();
    const user = userEvent.setup();

    await user.click(
      screen.getByRole('checkbox', { name: 'Plano general de la ubicación' })
    );
    await user.click(screen.getByRole('button', { name: 'Desmarcar todos' }));

    expect(
      screen.getByRole('button', { name: /Descargar PDF/ })
    ).toBeDisabled();
  });

  it('disables download when there are no placed beds in the location', () => {
    renderModal(vi.fn(), []);

    expect(
      screen.getByText('No hay bancales emplazados en esta ubicación')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Descargar PDF/ })
    ).toBeDisabled();
  });

  it('restores the default selection when the modal is reopened', async () => {
    const { rerender } = renderModal();
    const user = userEvent.setup();
    await user.click(screen.getByRole('checkbox', { name: 'Bancal Sur' }));

    rerender(buildModal(false));
    rerender(buildModal(true));

    expect(screen.getByRole('checkbox', { name: 'Bancal Sur' })).toBeChecked();
  });

  it('exports the configured selection and closes on a successful download', async () => {
    const onClose = vi.fn();
    renderModal(onClose);
    const user = userEvent.setup();
    await user.click(
      screen.getByRole('checkbox', { name: 'Líneas de cota métricas' })
    );

    await user.click(await readyDownload());

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(exportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          showDimensions: false,
          showCompass: true,
          selectedBedIds: ['bed-1']
        })
      })
    );
  });

  it('keeps the modal open and shows the localized error instead of the raw failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    exportMock.mockRejectedValueOnce(new Error('boom'));
    const onClose = vi.fn();
    renderModal(onClose);
    const user = userEvent.setup();

    await user.click(await readyDownload());

    await waitFor(() =>
      expect(toastStore.getSnapshot().map((toast) => toast.message)).toEqual([
        'No se pudo generar el documento PDF. Inténtalo de nuevo.'
      ])
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
