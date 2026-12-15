import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SowingHolePanel, {
  type SowingHoleSeedItem
} from '../../../../src/components/beds/layout/SowingHolePanel';
import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/seeds';
import { useSeedLot } from '../../../../src/shared/hooks/useSeedLots';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';

vi.mock('../../../../src/shared/hooks/useSeedLots', () => ({
  useSeedLot: vi.fn()
}));

const mockedUseSeedLot = vi.mocked(useSeedLot);

describe('SowingHolePanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseSeedLot.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false
    } as ReturnType<typeof useSeedLot>);
  });

  it('lists each seed and calls onRemoveSeed for unsaved seed', () => {
    const onRemoveSeed = vi.fn();
    const onThinSeed = vi.fn();
    const seeds: readonly SowingHoleSeedItem[] = [
      { id: 's1', number: 1, isSaved: false },
      { id: 's2', number: 2, isSaved: true }
    ];

    render(
      <SowingHolePanel
        count={2}
        seeds={seeds}
        onRemoveSeed={onRemoveSeed}
        onThinSeed={onThinSeed}
      />
    );

    expect(screen.getByText('Semilla 1')).toBeInTheDocument();
    expect(screen.getByText('Semilla 2')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Borrar' })[0]);
    expect(onRemoveSeed).toHaveBeenCalledWith('s1');
    expect(screen.getAllByRole('button', { name: 'Aclarar…' })).toHaveLength(1);
  });

  it('offers both Borrar and Aclarar on a saved seed', () => {
    const onRemoveSeed = vi.fn();

    render(
      <SowingHolePanel
        count={1}
        seeds={[{ id: 's1', number: 1, isSaved: true }]}
        onRemoveSeed={onRemoveSeed}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }));
    expect(onRemoveSeed).toHaveBeenCalledWith('s1');
    expect(
      screen.getByRole('button', { name: 'Aclarar…' })
    ).toBeInTheDocument();
  });

  it('calls onThinSeed when clicking Aclarar on a saved seed', () => {
    const onRemoveSeed = vi.fn();
    const onThinSeed = vi.fn();
    const seeds: readonly SowingHoleSeedItem[] = [
      { id: 's1', number: 1, isSaved: true }
    ];

    render(
      <SowingHolePanel
        count={1}
        seeds={seeds}
        onRemoveSeed={onRemoveSeed}
        onThinSeed={onThinSeed}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Aclarar…' }));
    expect(onThinSeed).toHaveBeenCalledWith('s1');
  });

  it('explains what each action leaves in the record', () => {
    render(
      <SowingHolePanel
        count={1}
        seeds={[{ id: 's1', number: 1, isSaved: true }]}
      />
    );

    expect(
      screen.getByRole('button', { name: 'Borrar' })
    ).toHaveAccessibleDescription(
      'Para una semilla sembrada por error. Se borra sin dejar rastro y no cuenta para la rotación.'
    );
    expect(
      screen.getByRole('button', { name: 'Aclarar…' })
    ).toHaveAccessibleDescription(
      'Para una plántula sobrante o una semilla que no germinó. Queda en el historial como muerta.'
    );
  });

  it('shows seed lot label when seedLotId is provided and loaded', () => {
    mockedUseSeedLot.mockReturnValue({
      data: buildSeedLot({ variety: 'Negro de Santiago' }),
      isLoading: false,
      isError: false
    } as ReturnType<typeof useSeedLot>);

    render(
      <SowingHolePanel
        count={2}
        seeds={[{ id: 's1', number: 1, isSaved: false }]}
        seedLotId="lot-1"
      />
    );

    expect(screen.getByText(/Negro de Santiago/)).toBeInTheDocument();
    expect(mockedUseSeedLot).toHaveBeenCalledWith('lot-1');
  });

  it('shows loading state while seed lot is loading', () => {
    mockedUseSeedLot.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false
    } as ReturnType<typeof useSeedLot>);

    render(
      <SowingHolePanel
        count={2}
        seeds={[{ id: 's1', number: 1, isSaved: false }]}
        seedLotId="lot-1"
      />
    );

    expect(screen.getByText('Cargando lotes…')).toBeInTheDocument();
  });

  it('shows unavailable lot message when seed lot fetch fails', () => {
    mockedUseSeedLot.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true
    } as ReturnType<typeof useSeedLot>);

    render(
      <SowingHolePanel
        count={2}
        seeds={[{ id: 's1', number: 1, isSaved: false }]}
        seedLotId="lot-1"
      />
    );

    expect(
      screen.getByText(t('seeds.sowing.lot_unavailable'))
    ).toBeInTheDocument();
  });

  it('renders for a loose crop with seedLotId without seed rows', () => {
    mockedUseSeedLot.mockReturnValue({
      data: buildSeedLot({ variety: 'Negro de Santiago' }),
      isLoading: false,
      isError: false
    } as ReturnType<typeof useSeedLot>);

    render(<SowingHolePanel seedLotId="lot-1" />);

    expect(screen.getByText('Lote de semilla')).toBeInTheDocument();
    expect(screen.getByText(/Negro de Santiago/)).toBeInTheDocument();
    expect(screen.queryByText(/Semilla/)).not.toBeInTheDocument();
  });
});
