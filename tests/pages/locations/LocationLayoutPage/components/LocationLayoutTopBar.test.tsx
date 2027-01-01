import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import LocationLayoutTopBar, {
  type LocationLayoutTopBarProps
} from '../../../../../src/pages/locations/LocationLayoutPage/components/LocationLayoutTopBar';
import '../../../../../src/i18n/messages/beds';

function buildProps(
  overrides: Partial<LocationLayoutTopBarProps> = {}
): LocationLayoutTopBarProps {
  return {
    mode: 'read',
    onModeChange: vi.fn(),
    isPlanting: false,
    isPosition: false,
    toolMode: 'select',
    onSelectToolMode: vi.fn(),
    isSavingPlacement: false,
    hasPlantingChanges: false,
    pendingPlantingCount: 0,
    onSavePlanting: vi.fn(),
    onDiscardPlanting: vi.fn(),
    hasPositionChanges: false,
    isSavingPosition: false,
    onSavePosition: vi.fn(),
    onDiscardPosition: vi.fn(),
    gridSnapEnabled: false,
    onToggleGridSnap: vi.fn(),
    neighborSnapEnabled: false,
    onToggleNeighborSnap: vi.fn(),
    onExportPdf: vi.fn(),
    addTriggerRef: { current: null },
    addBlockedReasonKey: null,
    onSelectAddOption: vi.fn(),
    ...overrides
  };
}

describe('LocationLayoutTopBar export action', () => {
  it('renders the export button', () => {
    render(<LocationLayoutTopBar {...buildProps()} />);

    expect(
      screen.getByRole('button', { name: 'Exportar a PDF' })
    ).toBeInTheDocument();
  });

  it('invokes the export callback on click', async () => {
    const onExportPdf = vi.fn();
    render(<LocationLayoutTopBar {...buildProps({ onExportPdf })} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Exportar a PDF' })
    );

    expect(onExportPdf).toHaveBeenCalledTimes(1);
  });

  it('disables the export button when requested', () => {
    render(<LocationLayoutTopBar {...buildProps({ exportDisabled: true })} />);

    expect(
      screen.getByRole('button', { name: 'Exportar a PDF' })
    ).toBeDisabled();
  });
});

describe('LocationLayoutTopBar snap toggles', () => {
  it('shows magnet snap toggles only in position mode', () => {
    const { rerender } = render(
      <LocationLayoutTopBar {...buildProps({ isPosition: false })} />
    );

    expect(
      screen.queryByRole('group', { name: 'Ajuste magnético' })
    ).not.toBeInTheDocument();

    rerender(<LocationLayoutTopBar {...buildProps({ isPosition: true })} />);

    expect(
      screen.getByRole('group', { name: 'Ajuste magnético' })
    ).toBeInTheDocument();
  });

  it('toggles grid snap from the top bar in position mode', async () => {
    const onToggleGridSnap = vi.fn();
    render(
      <LocationLayoutTopBar
        {...buildProps({ isPosition: true, onToggleGridSnap })}
      />
    );

    await userEvent.click(
      screen.getByRole('switch', { name: 'Ajustar a la rejilla' })
    );

    expect(onToggleGridSnap).toHaveBeenCalledTimes(1);
  });

  it('no longer renders the standalone layers popover trigger', () => {
    render(<LocationLayoutTopBar {...buildProps({ isPosition: true })} />);

    expect(
      screen.queryByRole('button', { name: 'Capas' })
    ).not.toBeInTheDocument();
  });

  it('leaves saving, snapping and exporting to other places on a touch screen', () => {
    render(
      <LocationLayoutTopBar
        {...buildProps({
          isPosition: true,
          isMobile: true,
          hasPositionChanges: true,
          moreMenu: <button type="button">Más</button>
        })}
      />
    );

    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Guardar|Descartar|Exportar/ })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Más' })).toBeVisible();
  });

  it('renders visible short labels for snap toggles when isMobile is false in position mode', () => {
    render(
      <LocationLayoutTopBar
        {...buildProps({ isPosition: true, isMobile: false })}
      />
    );

    expect(screen.getByText('Rejilla')).toBeInTheDocument();
    expect(screen.getByText('Alinear')).toBeInTheDocument();
  });
});

describe('LocationLayoutTopBar unified add action', () => {
  it.each<[string, Partial<LocationLayoutTopBarProps>]>([
    ['read', { mode: 'read', isPosition: false }],
    ['position', { mode: 'position', isPosition: true }]
  ])('renders single "Añadir" button in %s mode', (_mode, modeProps) => {
    render(<LocationLayoutTopBar {...buildProps(modeProps)} />);

    expect(screen.getAllByRole('button', { name: 'Añadir' })).toHaveLength(1);
    expect(
      screen.queryByRole('button', { name: 'Añadir invernadero' })
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nuevo bancal' })).toBeNull();
  });

  it('renders the "Añadir" trigger as an icon-only button on mobile', () => {
    render(<LocationLayoutTopBar {...buildProps({ isMobile: true })} />);

    const trigger = screen.getByRole('button', { name: 'Añadir' });
    expect(trigger).toHaveAttribute('aria-label', 'Añadir');
    expect(trigger).not.toHaveTextContent('Añadir');
  });

  it('shows the "Añadir" label next to the icon on desktop', () => {
    render(<LocationLayoutTopBar {...buildProps({ isMobile: false })} />);

    const trigger = screen.getByRole('button', { name: 'Añadir' });
    expect(trigger).not.toHaveAttribute('aria-label');
    expect(trigger).toHaveTextContent('Añadir');
  });

  it('omits "Añadir" button in plants mode', () => {
    render(
      <LocationLayoutTopBar
        {...buildProps({ mode: 'plants', isPlanting: true })}
      />
    );

    expect(screen.queryByRole('button', { name: 'Añadir' })).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Añadir invernadero' })
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nuevo bancal' })).toBeNull();
  });
});
