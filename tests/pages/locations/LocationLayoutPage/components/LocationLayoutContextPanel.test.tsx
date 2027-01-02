import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import LocationLayoutContextPanel from '../../../../../src/pages/locations/LocationLayoutPage/components/LocationLayoutContextPanel';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { LayoutEditor } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantPlacement';
import { t } from '../../../../../src/i18n/core/t';
import '../../../../../src/i18n/messages/beds';

type Placement = ReturnType<typeof useLayoutPlantPlacement>;

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  );
}

const selectedBed: ResolvedBed = {
  id: 'bed-1',
  name: 'Bancal Norte',
  width: 120,
  height: 240,
  shape: { kind: 'rectangle' },
  position: { x: 10, y: 20 },
  rotation: 0
};

function buildEditor(overrides: Partial<LayoutEditor> = {}): LayoutEditor {
  return {
    mode: 'position',
    unplacedBeds: [],
    unplacedGreenhouses: [],
    placedBeds: [selectedBed],
    placeBed: vi.fn(),
    greenhouse: { place: vi.fn() },
    deselectBed: vi.fn(),
    renameBedInline: vi.fn(),
    setSelectedRotation: vi.fn(),
    ...overrides
  } as unknown as LayoutEditor;
}

function buildPlacement(): Placement {
  return {
    toolMode: 'brush',
    activePlant: null,
    holeSelection: null,
    selectedCrops: [],
    allCrops: [],
    cropDetails: { cropIds: new Set() },
    cancelPalettePlant: vi.fn()
  } as unknown as Placement;
}

describe('LocationLayoutContextPanel in position mode', () => {
  it('does not auto-mount the bed properties panel when a bed is selected', () => {
    render(
      <LocationLayoutContextPanel
        isPlanting={false}
        isPosition
        selectedBed={selectedBed}
        editor={buildEditor()}
        placement={buildPlacement()}
      />
    );

    expect(
      screen.queryByRole('region', { name: 'Propiedades del bancal' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Propiedades del bancal')
    ).not.toBeInTheDocument();
  });

  it('still renders the unplaced beds tray when beds remain to place', () => {
    render(
      <LocationLayoutContextPanel
        isPlanting={false}
        isPosition
        selectedBed={selectedBed}
        editor={buildEditor({
          unplacedBeds: [
            {
              id: 'bed-2',
              name: 'Bancal Sur',
              width: 80,
              height: 100,
              shape: { kind: 'rectangle' },
              position: null,
              rotation: 0
            }
          ]
        })}
        placement={buildPlacement()}
      />
    );

    expect(
      screen.getAllByRole('region', { name: 'Elementos sin colocar' }).length
    ).toBeGreaterThan(0);
  });
});

describe('LocationLayoutContextPanel botanical catalog', () => {
  const CLOSE_NAME = 'Cerrar catálogo de plantas';

  it('has no close control in the catalog header on desktop', () => {
    renderWithClient(
      <LocationLayoutContextPanel
        isPlanting
        isPosition={false}
        editor={buildEditor({ mode: 'plants' })}
        placement={buildPlacement()}
      />
    );

    expect(
      screen.getByRole('heading', { name: t('bed.placement.palette_title') })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: CLOSE_NAME })
    ).not.toBeInTheDocument();
  });
});
