import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SowingHoleBar from '../../../../src/components/beds/layout/SowingHoleBar';
import { SOWING_HOLE_BAR_VARIANTS } from '../../../../src/components/beds/layout/sowingHoleBarVariants';
import '../../../../src/i18n/messages/beds';
import '../../../../src/i18n/messages/seeds';
import { ControlLockContext } from '../../../../src/shared/hooks/controlLock';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';

const VARIANTS = Object.values(SOWING_HOLE_BAR_VARIANTS);

describe.each(VARIANTS)('SowingHoleBar as a %s', (variant) => {
  it('renders input with current value and calls onSeedsTextChange', () => {
    const onSeedsTextChange = vi.fn();

    render(
      <SowingHoleBar
        variant={variant}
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

  it('can be read but not typed in while the plan is saved', () => {
    render(
      <ControlLockContext value>
        <SowingHoleBar
          variant={variant}
          seedsText="4"
          onSeedsTextChange={vi.fn()}
          isValid={true}
          isLoading={false}
        />
      </ControlLockContext>
    );

    const input = screen.getByLabelText('Semillas por golpe');
    expect(input).toHaveAttribute('readonly');
    expect(input).toBeEnabled();
  });
});

describe.each(VARIANTS)('SowingHoleBar seed lots as a %s', (variant) => {
  it('renders seed lot selector with Ninguno and options', () => {
    const lot1 = buildSeedLot({ id: 'lot-1', variety: 'Cherry' });
    const onSeedLotChange = vi.fn();

    render(
      <SowingHoleBar
        variant={variant}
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

  it.each([
    ['lot-1', 'Caduca el 31 de diciembre de 2099'],
    [null, '']
  ])('describes the chosen lot %s with its expiry', (seedLotId, text) => {
    render(
      <SowingHoleBar
        variant={variant}
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid
        isLoading={false}
        seedLots={[buildSeedLot({ id: 'lot-1', expiresAt: '2099-12-31' })]}
        seedLotId={seedLotId}
      />
    );

    expect(
      screen.getByLabelText('Lote de semilla')
    ).toHaveAccessibleDescription(text);
  });

  it('displays Sin lotes when list is empty and not loading', () => {
    render(
      <SowingHoleBar
        variant={variant}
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

describe('SowingHoleBar around its fields', () => {
  it.each(VARIANTS)(
    'has no group nor heading of its own as a %s',
    (variant) => {
      render(
        <SowingHoleBar
          variant={variant}
          seedsText="3"
          onSeedsTextChange={vi.fn()}
          isValid={true}
          isLoading={false}
        />
      );

      expect(screen.queryByRole('group')).not.toBeInTheDocument();
      expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    }
  );

  it('shows the day field before the seeds per hole as a bar', () => {
    render(
      <SowingHoleBar
        variant={SOWING_HOLE_BAR_VARIANTS.bar}
        dayField={<input type="number" aria-label="Día de siembra" />}
        seedsText="3"
        onSeedsTextChange={vi.fn()}
        isValid={true}
        isLoading={false}
      />
    );

    const [day, seeds] = screen.getAllByRole('spinbutton');
    expect(day).toHaveAccessibleName('Día de siembra');
    expect(seeds).toHaveAccessibleName('Semillas por golpe');
  });
});
