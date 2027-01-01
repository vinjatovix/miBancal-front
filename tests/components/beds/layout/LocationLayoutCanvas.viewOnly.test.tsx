import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActiveAssociationLink } from '../../../../src/components/beds/associations/types/cropAssociationTypes';
import LocationLayoutCanvas, {
  type LocationLayoutCanvasProps
} from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import {
  LAYOUT_MODES,
  type LayoutMode,
  type ResolvedBed,
  type ResolvedGreenhouse
} from '../../../../src/components/beds/layout/utils/layoutTypes';
import { useBedViewport } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import '../../../../src/i18n/messages/seeds';
import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../src/types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';

const BED: ResolvedBed = {
  id: 'bed-1',
  name: 'Tomates',
  width: 100,
  height: 50,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const GREENHOUSE: ResolvedGreenhouse = {
  id: 'greenhouse-1',
  name: 'Invernadero',
  width: 300,
  height: 200,
  position: { x: 400, y: 400 },
  rotation: 0
};

const TOMATO: CropPlacementItem = {
  id: 'tomato',
  bedId: BED.id,
  plantId: 'plant-1',
  commonName: 'Tomate',
  scientificName: 'Solanum lycopersicum',
  position: { x: 20, y: 20 },
  vitalRadius: 10,
  growthStatus: 'growing',
  version: 1
};

const LINK: ActiveAssociationLink = {
  id: 'link-1',
  cropA: {
    id: TOMATO.id,
    plantId: 'plant-1',
    bedId: BED.id,
    commonName: 'Tomate',
    x: 20,
    y: 20,
    vitalRadius: 10
  },
  cropB: {
    id: 'basil',
    plantId: 'plant-2',
    bedId: BED.id,
    commonName: 'Albahaca',
    x: 60,
    y: 20,
    vitalRadius: 10
  },
  distanceCm: 40,
  effectiveReachCm: 120,
  scope: 'intra_bed',
  relations: [buildPlantRelation({ type: 'beneficial' })],
  visualPolarity: 'beneficial',
  isWarningPriority: false,
  midpoint: { x: 40, y: 20 }
};

const POINTERS = { mouse: 'mouse', touch: 'touch' } as const;
type PointerKind = (typeof POINTERS)[keyof typeof POINTERS];

const ALL_MODES = Object.values(LAYOUT_MODES);

const changeHandlers = {
  onSelectBed: vi.fn(),
  onDeselect: vi.fn(),
  onSurfaceTap: vi.fn(),
  onBedMove: vi.fn(),
  onBedRotate: vi.fn(),
  onBedDragStart: vi.fn(),
  onBedDragMove: vi.fn(),
  onBedDragEnd: vi.fn(),
  onCropSelect: vi.fn(),
  onCropClick: vi.fn(),
  onInspectCrop: vi.fn(),
  onSelectAssociationLink: vi.fn(),
  onBrushPointerDown: vi.fn(),
  onBrushPointerMove: vi.fn(),
  onBrushPointerUp: vi.fn(),
  onMarqueePointerDown: vi.fn(),
  onMarqueePointerMove: vi.fn(),
  onMarqueePointerUp: vi.fn()
} satisfies Partial<LocationLayoutCanvasProps>;

const greenhouseHandlers = {
  onSelect: vi.fn(),
  onRotate: vi.fn(),
  onDragStart: vi.fn(),
  onDragMove: vi.fn(),
  onDragEnd: vi.fn()
};

interface CanvasCase {
  readonly mode: LayoutMode;
  readonly isViewOnly?: boolean;
  readonly toolMode?: PlantingToolMode;
}

function Canvas({
  mode,
  isViewOnly = true,
  toolMode = PLANTING_TOOLS.brush
}: CanvasCase) {
  const viewport = useBedViewport();
  return (
    <>
      <output data-testid="view">
        {JSON.stringify({ zoom: viewport.zoom, panX: viewport.panX })}
      </output>
      <LocationLayoutCanvas
        beds={[BED]}
        greenhouses={[GREENHOUSE]}
        greenhouseHandlers={greenhouseHandlers}
        cropsByBed={new Map([[BED.id, [TOMATO]]])}
        associationLinks={[LINK]}
        showPlants
        viewBox="0 0 1000 1000"
        label="Plano a escala"
        mode={mode}
        toolMode={toolMode}
        selectedId={BED.id}
        viewport={viewport}
        isViewOnly={isViewOnly}
        {...changeHandlers}
      />
    </>
  );
}

const surface = () => screen.getByRole('graphics-document');
const bed = () => screen.getByRole('button', { name: /^Bancal Tomates/ });
const greenhouse = () =>
  screen.getByRole('button', { name: /^Invernadero Invernadero/ });
const crop = () => screen.getByRole('button', { name: /^Tomate/ });
const line = () => screen.getByRole('button', { name: /Albahaca/ });

const PLACES: readonly (readonly [
  string,
  () => Element,
  readonly LayoutMode[]
])[] = [
  ['the floor', surface, ALL_MODES],
  ['a bed', bed, ALL_MODES],
  ['a greenhouse', greenhouse, ALL_MODES],
  ['a crop', crop, [LAYOUT_MODES.read, LAYOUT_MODES.plants]],
  ['an association line', line, [LAYOUT_MODES.read, LAYOUT_MODES.plants]]
];

const PRESSES = PLACES.flatMap(([place, target, modes]) =>
  modes.flatMap((mode) =>
    Object.values(POINTERS).map(
      (pointerType) => [place, mode, pointerType, target] as const
    )
  )
);

function at(pointerType: PointerKind, clientX: number, pointerId = 1) {
  return { pointerId, pointerType, clientX, clientY: 500, button: 0 };
}

function view(): { readonly zoom: number; readonly panX: number } {
  return JSON.parse(screen.getByTestId('view').textContent ?? '{}');
}

function expectNothingCalled(): void {
  for (const handler of [
    ...Object.values(changeHandlers),
    ...Object.values(greenhouseHandlers)
  ])
    expect(handler).not.toHaveBeenCalled();
}

function tap(target: Element, pointerType: PointerKind): void {
  fireEvent.pointerDown(target, at(pointerType, 500));
  fireEvent.pointerUp(target, at(pointerType, 500));
  fireEvent.click(target);
}

class IdentityDOMPoint {
  readonly x: number;
  readonly y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  matrixTransform(): { x: number; y: number } {
    return { x: this.x / 10, y: this.y / 20 };
  }
}

const originalDOMPoint = globalThis.DOMPoint;
const originalGetScreenCTM = Object.getOwnPropertyDescriptor(
  SVGElement.prototype,
  'getScreenCTM'
);

beforeEach(() => {
  vi.clearAllMocks();
  stubPointerCapture();
  globalThis.DOMPoint = IdentityDOMPoint as unknown as typeof DOMPoint;
  Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
    configurable: true,
    value: () => ({ a: 1, d: 1, inverse: () => ({}) })
  });
});

afterEach(() => {
  restorePointerCapture();
  globalThis.DOMPoint = originalDOMPoint;
  if (originalGetScreenCTM)
    Object.defineProperty(
      SVGElement.prototype,
      'getScreenCTM',
      originalGetScreenCTM
    );
  else Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
});

describe('LocationLayoutCanvas while it can only be looked at', () => {
  it.each(PRESSES)(
    'pans when %s is dragged in %s mode with %s',
    (_place, mode, pointerType, target) => {
      render(<Canvas mode={mode} />);

      fireEvent.pointerDown(target(), at(pointerType, 500));
      fireEvent.pointerMove(target(), at(pointerType, 560));
      fireEvent.pointerUp(target(), at(pointerType, 560));

      expect(view()).toEqual({ zoom: 1, panX: 60 });
      expectNothingCalled();
    }
  );

  it.each(PRESSES)(
    'does nothing when %s is tapped in %s mode with %s',
    (_place, mode, pointerType, target) => {
      render(<Canvas mode={mode} />);

      tap(target(), pointerType);

      expectNothingCalled();
      expect(view()).toEqual({ zoom: 1, panX: 0 });
    }
  );

  it.each(ALL_MODES)('zooms with two fingers in %s mode', (mode) => {
    render(<Canvas mode={mode} />);

    fireEvent.pointerDown(bed(), at(POINTERS.touch, 400, 1));
    fireEvent.pointerDown(surface(), at(POINTERS.touch, 600, 2));
    fireEvent.pointerMove(surface(), at(POINTERS.touch, 700, 2));
    fireEvent.pointerUp(surface(), at(POINTERS.touch, 700, 2));
    fireEvent.pointerUp(bed(), at(POINTERS.touch, 400, 1));

    expect(view().zoom).toBe(1.5);
    expectNothingCalled();
  });

  it.each(ALL_MODES)(
    'keeps the focus on a bed whose keys do nothing in %s mode',
    (mode) => {
      render(<Canvas mode={mode} />);
      act(() => bed().focus());

      for (const key of ['Enter', ' ', 'ArrowRight', '[', ']'])
        fireEvent.keyDown(bed(), { key });

      expectNothingCalled();
      expect(bed()).toHaveFocus();
    }
  );

  it('ignores the keys of a greenhouse and of an association line', () => {
    const { rerender } = render(<Canvas mode={LAYOUT_MODES.position} />);
    fireEvent.keyDown(greenhouse(), { key: 'Enter' });
    fireEvent.keyDown(greenhouse(), { key: 'r' });
    rerender(<Canvas mode={LAYOUT_MODES.read} />);
    fireEvent.keyDown(line(), { key: 'Enter' });
    fireEvent.keyDown(crop(), { key: 'Enter' });

    expectNothingCalled();
  });

  it.each(ALL_MODES)(
    'keeps panning when the plan is released during the drag in %s mode',
    (mode) => {
      const { rerender } = render(<Canvas mode={mode} />);
      fireEvent.pointerDown(bed(), at(POINTERS.mouse, 500));
      fireEvent.pointerMove(bed(), at(POINTERS.mouse, 520));

      rerender(<Canvas mode={mode} isViewOnly={false} />);
      fireEvent.pointerMove(bed(), at(POINTERS.mouse, 560));
      fireEvent.pointerUp(bed(), at(POINTERS.mouse, 560));
      fireEvent.click(bed());

      expect(view().panX).toBe(60);
      expectNothingCalled();
    }
  );

  it.each([
    ['the brush', LAYOUT_MODES.plants, PLANTING_TOOLS.brush, bed],
    ['the selection', LAYOUT_MODES.plants, PLANTING_TOOLS.select, crop],
    ['the floor', LAYOUT_MODES.position, PLANTING_TOOLS.brush, surface],
    ['a crop', LAYOUT_MODES.read, PLANTING_TOOLS.brush, crop]
  ] as const)(
    'does nothing with %s when the plan is released during a tap',
    (_case, mode, toolMode, target) => {
      const { rerender } = render(<Canvas mode={mode} toolMode={toolMode} />);
      fireEvent.pointerDown(target(), at(POINTERS.touch, 500));

      rerender(<Canvas mode={mode} toolMode={toolMode} isViewOnly={false} />);
      fireEvent.pointerUp(target(), at(POINTERS.touch, 500));
      fireEvent.click(target());

      expectNothingCalled();
    }
  );

  it.each(ALL_MODES)(
    'keeps panning a floor drag begun before in %s mode',
    (mode) => {
      const { rerender } = render(<Canvas mode={mode} isViewOnly={false} />);
      const farFromTheBed = 5000;
      fireEvent.pointerDown(surface(), at(POINTERS.mouse, farFromTheBed));
      rerender(<Canvas mode={mode} />);

      fireEvent.pointerMove(surface(), at(POINTERS.mouse, farFromTheBed + 60));
      fireEvent.pointerUp(surface(), at(POINTERS.mouse, farFromTheBed + 60));

      expect(view().panX).toBe(60);
      expectNothingCalled();
    }
  );

  it('moves no brush while the mouse passes over a bed', () => {
    render(<Canvas mode={LAYOUT_MODES.plants} />);

    fireEvent.pointerMove(bed(), at(POINTERS.mouse, 500));

    expectNothingCalled();
  });

  it('answers the first tap after being released', () => {
    const { rerender } = render(<Canvas mode={LAYOUT_MODES.read} />);
    tap(crop(), POINTERS.mouse);
    rerender(<Canvas mode={LAYOUT_MODES.read} isViewOnly={false} />);

    tap(crop(), POINTERS.mouse);

    expect(changeHandlers.onCropSelect).toHaveBeenCalledExactlyOnceWith(
      TOMATO.id
    );
  });
});
