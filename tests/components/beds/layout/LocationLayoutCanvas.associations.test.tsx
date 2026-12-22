import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutCanvas, {
  type LocationLayoutCanvasProps
} from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import type { ActiveAssociationLink } from '../../../../src/components/beds/associations/types/cropAssociationTypes';
import type { BedViewportState } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import '../../../../src/i18n/messages/beds';
import {
  buildCropPlacement,
  buildCropsByBed,
  buildResolvedBed
} from '../../../fixtures/layoutTouchFixtures';
import { buildPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';

const BED = buildResolvedBed({ position: { x: 0, y: 0 } });

const CROPS = buildCropsByBed([
  buildCropPlacement({ position: { x: 60, y: 120 } })
]);

const LINK: ActiveAssociationLink = {
  id: 'link-1',
  cropA: {
    id: 'crop-1',
    plantId: 'plant-a',
    bedId: BED.id,
    commonName: 'Tomate',
    x: 60,
    y: 120,
    vitalRadius: 20
  },
  cropB: {
    id: 'cursor-preview-bed-1-0',
    plantId: 'plant-b',
    bedId: BED.id,
    commonName: 'Albahaca',
    x: 30,
    y: 30,
    vitalRadius: 10
  },
  distanceCm: 96,
  effectiveReachCm: 120,
  scope: 'intra_bed',
  relations: [buildPlantRelation({ type: 'beneficial' })],
  visualPolarity: 'beneficial',
  isWarningPriority: false,
  midpoint: { x: 45, y: 75 }
};

const PRESS = {
  pointerId: 1,
  pointerType: 'mouse',
  clientX: 30,
  clientY: 30
};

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

function renderCanvas(overrides: Partial<LocationLayoutCanvasProps> = {}) {
  const onBrushPointerDown = vi.fn();
  const onSelectAssociationLink = vi.fn();
  render(
    <LocationLayoutCanvas
      beds={[BED]}
      viewBox="0 0 400 400"
      label="Layout"
      mode="plants"
      toolMode="brush"
      selectedId={BED.id}
      viewport={buildViewport()}
      cropsByBed={CROPS}
      associationLinks={[LINK]}
      onBrushPointerDown={onBrushPointerDown}
      onSelectAssociationLink={onSelectAssociationLink}
      {...overrides}
    />
  );
  return { onBrushPointerDown, onSelectAssociationLink };
}

function associationLine(): Element {
  const line = document.querySelector('.crop-association-line');
  if (!line) throw new Error('association line not rendered');
  return line;
}

function pressAndClick(target: Element): void {
  fireEvent.pointerDown(target, PRESS);
  fireEvent.click(target, PRESS);
}

beforeEach(() => {
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restoreCanvasGeometry();
});

describe('LocationLayoutCanvas - association lines while sowing', () => {
  it.each([
    ['a plant is chosen to sow', { isSowing: true }],
    ['crops are being placed', { isPlacingCrops: true }]
  ] as const)('lets the pointer through the lines when %s', (_state, props) => {
    const { onBrushPointerDown, onSelectAssociationLink } = renderCanvas(props);

    pressAndClick(associationLine());

    expect(associationLine()).toHaveAttribute('pointer-events', 'none');
    expect(onBrushPointerDown).toHaveBeenCalledWith({ x: 30, y: 30 });
    expect(onSelectAssociationLink).not.toHaveBeenCalled();
  });

  it('keeps the lines visible and announced while sowing', () => {
    renderCanvas({ isSowing: true });

    expect(
      document.querySelector('.crop-association-line__visual')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /entre tomate y albahaca/i })
    ).toBeInTheDocument();
  });

  it('keeps the lines clickable without a plant chosen to sow', () => {
    const { onBrushPointerDown, onSelectAssociationLink } = renderCanvas({
      isSowing: false
    });

    pressAndClick(
      screen.getByRole('button', { name: /entre tomate y albahaca/i })
    );

    expect(associationLine()).not.toHaveAttribute('pointer-events');
    expect(onBrushPointerDown).not.toHaveBeenCalled();
    expect(onSelectAssociationLink).toHaveBeenCalledWith(LINK);
  });
});
