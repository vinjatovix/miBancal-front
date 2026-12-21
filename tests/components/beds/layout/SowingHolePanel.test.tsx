import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SowingHolePanel, {
  type SowingHoleSeedItem
} from '../../../../src/components/beds/layout/SowingHolePanel';
import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/seeds';
import '../../../../src/i18n/messages/transplant';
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
      { id: 's1', number: 1, isSaved: false, isLiving: true },
      { id: 's2', number: 2, isSaved: true, isLiving: true }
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
        seeds={[{ id: 's1', number: 1, isSaved: true, isLiving: true }]}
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
      { id: 's1', number: 1, isSaved: true, isLiving: true }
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
        seeds={[{ id: 's1', number: 1, isSaved: true, isLiving: true }]}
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
      'Para una plántula sobrante o una semilla que no germinó. No cuenta para la rotación.'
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
        seeds={[{ id: 's1', number: 1, isSaved: false, isLiving: true }]}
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
        seeds={[{ id: 's1', number: 1, isSaved: false, isLiving: true }]}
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
        seeds={[{ id: 's1', number: 1, isSaved: false, isLiving: true }]}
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

  describe('marking seeds to transplant', () => {
    const seeds: readonly SowingHoleSeedItem[] = [
      { id: 's1', number: 1, isSaved: true, isLiving: true },
      { id: 's2', number: 2, isSaved: true, isLiving: false },
      { id: 's3', number: 3, isSaved: false, isLiving: true },
      { id: 's4', number: 4, isSaved: true, isLiving: true }
    ];

    function renderMarkable(markedSeedIds: ReadonlySet<string> = new Set()) {
      const onToggleSeed = vi.fn();
      render(
        <SowingHolePanel
          count={seeds.length}
          seeds={seeds}
          markedSeedIds={markedSeedIds}
          onToggleSeed={onToggleSeed}
        />
      );
      return { onToggleSeed };
    }

    it('offers a checkbox for each living and saved seed', () => {
      renderMarkable();

      const group = screen.getByRole('group', {
        name: 'Semillas para trasplantar'
      });
      expect(
        within(group)
          .getAllByRole('checkbox')
          .map((box) => box.getAttribute('aria-label'))
      ).toEqual(['Trasplantar la semilla 1', 'Trasplantar la semilla 4']);
    });

    it('offers no checkbox for a dead or unsaved seed', () => {
      renderMarkable();

      expect(
        screen.queryByRole('checkbox', { name: 'Trasplantar la semilla 2' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('checkbox', { name: 'Trasplantar la semilla 3' })
      ).not.toBeInTheDocument();
    });

    it('calls onToggleSeed on click', () => {
      const { onToggleSeed } = renderMarkable();

      fireEvent.click(
        screen.getByRole('checkbox', { name: 'Trasplantar la semilla 4' })
      );

      expect(onToggleSeed).toHaveBeenCalledExactlyOnceWith('s4');
    });

    it('counts the marked seeds', () => {
      renderMarkable(new Set(['s1', 's4']));

      expect(
        screen.getByRole('checkbox', { name: 'Trasplantar la semilla 1' })
      ).toBeChecked();
      expect(
        screen.getByText('2 semillas marcadas para trasplantar')
      ).toBeInTheDocument();
    });

    it('leaves the unmarked seeds unchecked and counts a single mark', () => {
      renderMarkable(new Set(['s1']));

      expect(
        screen.getByRole('checkbox', { name: 'Trasplantar la semilla 1' })
      ).toBeChecked();
      expect(
        screen.getByRole('checkbox', { name: 'Trasplantar la semilla 4' })
      ).not.toBeChecked();
      expect(
        screen.getByText('1 semilla marcada para trasplantar')
      ).toBeInTheDocument();
    });

    it('shows no group, checkbox or count without marks or a mark handler', () => {
      render(<SowingHolePanel count={seeds.length} seeds={seeds} />);

      expect(screen.queryByRole('group')).not.toBeInTheDocument();
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
      expect(screen.queryByText(/marcadas para trasplantar/)).toBeNull();
    });
  });
});
