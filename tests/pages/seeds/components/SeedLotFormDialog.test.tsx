import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SeedLotFormDialog from '../../../../src/pages/seeds/components/SeedLotFormDialog/SeedLotFormDialog';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { showErrorToast } from '../../../../src/shared/toast/showErrorToast';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/shared/toast/showErrorToast', () => ({
  showErrorToast: vi.fn()
}));

const mockedShowErrorToast = vi.mocked(showErrorToast);

function renderDialog(
  props: Partial<React.ComponentProps<typeof SeedLotFormDialog>> = {}
) {
  const queryClient = createTestQueryClient();

  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    onSubmit: vi.fn().mockResolvedValue(undefined),
    ...props
  };

  const renderResult = render(
    <QueryClientProvider client={queryClient}>
      <SeedLotFormDialog {...defaultProps} />
    </QueryClientProvider>
  );

  return { ...renderResult, props: defaultProps };
}

describe('SeedLotFormDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders read-only plant in edit mode and never renders a quantity field', () => {
    const lot = buildSeedLot({ variety: 'Maravilla' });

    renderDialog({
      lot,
      initialPlantName: 'Lechuga'
    });

    expect(screen.getByText('Lechuga')).toBeInTheDocument();
    expect(
      screen.queryByRole('combobox', { name: /buscar planta/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/cantidad/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/cantidad/i)).not.toBeInTheDocument();
  });

  it('keeps the buttons outside the content that scrolls', () => {
    renderDialog();

    const footer = screen
      .getByRole('dialog')
      .querySelector<HTMLElement>('.modal-footer');

    expect(footer).toContainElement(
      screen.getByRole('button', { name: 'Cancelar' })
    );
    expect(footer).toContainElement(
      screen.getByRole('button', { name: 'Guardar lote' })
    );
  });

  it('shows client error when plant is not selected in create mode', async () => {
    const onSubmit = vi.fn();
    renderDialog({ onSubmit });

    fireEvent.click(screen.getByRole('button', { name: 'Guardar lote' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows client error when variety exceeds 100 characters', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    renderDialog({ onSubmit });

    const varietyInput = screen.getByPlaceholderText(
      'Ej. Maravilla de cuatro estaciones'
    );
    await user.type(varietyInput, 'a'.repeat(101));

    fireEvent.click(screen.getByRole('button', { name: 'Guardar lote' }));

    await waitFor(() => {
      expect(
        screen.getByText('La variedad no puede tener más de 100 caracteres.')
      ).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows server field error and triggers persistent toast on 400', async () => {
    const lot = buildSeedLot();
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError('Bad Request', 400, {
        variety: 'Variedad no permitida',
        supplier: 'Proveedor no válido'
      })
    );

    renderDialog({ lot, initialPlantName: 'Lechuga', onSubmit });

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(screen.getByText('Variedad no permitida')).toBeInTheDocument();
      expect(screen.getByText('Proveedor no válido')).toBeInTheDocument();
    });
    expect(mockedShowErrorToast).toHaveBeenCalledWith(
      undefined,
      expect.stringContaining('Variedad, Proveedor')
    );
  });

  it('calls onSubmit with payload and closes dialog on success', async () => {
    const lot = buildSeedLot({ variety: 'Antes' });
    const onClose = vi.fn();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    renderDialog({
      lot,
      initialPlantName: 'Lechuga',
      onClose,
      onSubmit
    });

    const varietyInput = screen.getByDisplayValue('Antes');
    await user.clear(varietyInput);
    await user.type(varietyInput, 'Despues');

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ variety: 'Despues' });
      expect(onClose).toHaveBeenCalled();
    });
  });
});
