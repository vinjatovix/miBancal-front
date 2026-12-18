import { render } from '@testing-library/react';
import { describe, it, vi } from 'vitest';

import LocationLayoutCanvas from '../../src/components/beds/layout/LocationLayoutCanvas';
import type { ResolvedBed } from '../../src/components/beds/layout/utils/layoutTypes';
import type { BedViewportState } from '../../src/components/beds/visualizer/hooks/useBedViewport';
import { expectNoAxeViolations } from '../test-utils/axe';
import '../../src/i18n/messages/beds';

const BEDS: readonly ResolvedBed[] = [
  {
    id: 'bed-1',
    name: 'Tomates',
    width: 100,
    height: 50,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0
  },
  {
    id: 'bed-2',
    name: 'Lechugas',
    width: 80,
    height: 80,
    shape: { kind: 'rectangle' },
    position: { x: 200, y: 200 },
    rotation: 0
  }
];

function buildViewport(): BedViewportState {
  return {
    zoom: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    zoomPercent: 100,
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    resetZoom: vi.fn(),
    fitToBounds: vi.fn(),
    panBy: vi.fn(),
    animateTo: vi.fn(),
    onPointerDown: vi.fn(),
    onPointerMove: vi.fn(),
    onPointerUp: vi.fn(),
    onWheel: vi.fn(),
    setMaxZoom: vi.fn()
  };
}

describe('LocationLayoutCanvas a11y', () => {
  it.each(['read', 'position'] as const)(
    'has no axe violations with interactive beds in %s mode',
    async (mode) => {
      const { container } = render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Plano de Huerto"
          mode={mode}
          selectedId="bed-1"
          viewport={buildViewport()}
        />
      );

      await expectNoAxeViolations(container);
    }
  );

  it('has no axe violations with a selected round bed', async () => {
    const round: ResolvedBed = {
      id: 'bed-round',
      name: 'Aromáticas',
      width: 60,
      height: 60,
      shape: { kind: 'circle' },
      position: { x: 100, y: 100 },
      rotation: 0
    };
    const { container } = render(
      <LocationLayoutCanvas
        beds={[...BEDS, round]}
        viewBox="0 0 400 400"
        label="Plano de Huerto"
        mode="position"
        selectedId="bed-round"
        viewport={buildViewport()}
      />
    );

    expect(container.querySelector('circle')).not.toBeNull();
    await expectNoAxeViolations(container);
  });
});
