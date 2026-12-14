import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SowingHoleBar from '../../../../src/components/beds/layout/SowingHoleBar';
import '../../../../src/i18n/messages/seeds';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';

describe('SowingHoleBar', () => {
  it('renders input with current value and calls onSeedsTextChange', () => {
    const onSeedsTextChange = vi.fn();

    render(
      <SowingHoleBar
        seedsText="4"
        onSeedsTextChange={onSeedsTextChange}
        isValid={true}
        isLoading={false}
      />
    );

    const input = screen.getByLabelText('Semillas por golpe');
    expect(input).toHaveValue(4);

    fireEvent.change(input, { target: { value: '5' } });
    expect(onSeedsTextChange).toHaveBeenCalledWith('5');
  });

  it('disables input and shows placeholder while loading', () => {
    render(
      <SowingHoleBar
        seedsText=""
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={true}
      />
    );

    const input = screen.getByLabelText('Semillas por golpe');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('placeholder', 'Calculando…');
  });

  it('shows validation error when value is invalid and not loading', () => {
    render(
      <SowingHoleBar
        seedsText="0"
        onSeedsTextChange={vi.fn()}
        isValid={false}
        isLoading={false}
      />
    );

    expect(
      screen.getByText('Introduce un entero del 1 al 20.')
    ).toBeInTheDocument();
    const input = screen.getByLabelText('Semillas por golpe');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('SowingHoleBar seed lots', () => {
  it('renders seed lot selector with Ninguno and options', () => {
    const lot1 = buildSeedLot({ id: 'lot-1', variety: 'Cherry' });
    const onSeedLotChange = vi.fn();

    render(
      <SowingHoleBar
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={false}
        seedLots={[lot1]}
        seedLotId="lot-1"
        onSeedLotChange={onSeedLotChange}
      />
    );

    const select = screen.getByLabelText('Lote de semilla');
    expect(select).toHaveValue('lot-1');
    expect(screen.getByRole('option', { name: 'Ninguno' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /^Cherry/ })).toBeInTheDocument();

    fireEvent.change(select, { target: { value: '' } });
    expect(onSeedLotChange).toHaveBeenCalledWith(null);
  });

  it('marks expired seed lots with Caducado', () => {
    const expiredLot = buildSeedLot({
      id: 'lot-e',
      variety: 'Roma',
      expiresAt: '2020-01-01'
    });

    render(
      <SowingHoleBar
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={false}
        seedLots={[expiredLot]}
      />
    );

    expect(
      screen.getByRole('option', { name: /^Roma.*\(Caducado\)/ })
    ).toBeInTheDocument();
  });

  it('displays Sin lotes when list is empty and not loading', () => {
    render(
      <SowingHoleBar
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={false}
        seedLots={[]}
      />
    );

    expect(screen.getByText('Sin lotes')).toBeInTheDocument();
  });

  it('displays loading state for seed lots', () => {
    render(
      <SowingHoleBar
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={false}
        isSeedLotsLoading={true}
      />
    );

    expect(screen.getByText('Cargando lotes…')).toBeInTheDocument();
  });

  it('displays error and retry button without disabling seeds input', () => {
    const onRetry = vi.fn();

    render(
      <SowingHoleBar
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={false}
        isSeedLotsError={true}
        onRetrySeedLots={onRetry}
      />
    );

    expect(screen.getByText('Error al cargar lotes')).toBeInTheDocument();
    const retryButton = screen.getByRole('button', { name: 'Reintentar' });
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);

    const seedsInput = screen.getByLabelText('Semillas por golpe');
    expect(seedsInput).toBeEnabled();
  });
});
