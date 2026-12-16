import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SowingHoleBar from '../../../../src/components/beds/layout/SowingHoleBar';
import '../../../../src/i18n/messages/beds';
import '../../../../src/i18n/messages/seeds';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';

const VARIANTS = ['bar', 'column'] as const;

describe.each(VARIANTS)('SowingHoleBar as a %s', (variant) => {
  it('renders input with current value and calls onSeedsTextChange', () => {
    const onSeedsTextChange = vi.fn();

    render(
      <SowingHoleBar
        variant={variant}
        plantName="Tomate"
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
        variant={variant}
        plantName="Tomate"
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
        variant={variant}
        plantName="Tomate"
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

describe.each(VARIANTS)('SowingHoleBar seed lots as a %s', (variant) => {
  it('renders seed lot selector with Ninguno and options', () => {
    const lot1 = buildSeedLot({ id: 'lot-1', variety: 'Cherry' });
    const onSeedLotChange = vi.fn();

    render(
      <SowingHoleBar
        variant={variant}
        plantName="Tomate"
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
        variant={variant}
        plantName="Tomate"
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
        variant={variant}
        plantName="Tomate"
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
        variant={variant}
        plantName="Tomate"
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
        variant={variant}
        plantName="Tomate"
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

describe('SowingHoleBar column variant', () => {
  it('groups the controls under a heading with the plant name', () => {
    render(
      <SowingHoleBar
        variant="column"
        plantName="Tomate"
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={false}
        seedLots={[buildSeedLot({ id: 'lot-1', variety: 'Cherry' })]}
      />
    );

    const group = screen.getByRole('group', { name: 'Sembrando: Tomate' });
    expect(
      within(group).getByRole('heading', { name: 'Sembrando: Tomate' })
    ).toBeInTheDocument();
    expect(
      within(group).getByRole('spinbutton', { name: 'Semillas por golpe' })
    ).toBeInTheDocument();
    expect(
      within(group).getByRole('combobox', { name: 'Lote de semilla' })
    ).toBeInTheDocument();
  });

  it('shows no group nor heading as a bar', () => {
    render(
      <SowingHoleBar
        plantName="Tomate"
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={false}
      />
    );

    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
