import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutCanvas from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import type { BedViewportState } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import type { ResolvedBed } from '../../../../src/components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import type { ActiveAssociationLink } from '../../../../src/components/beds/associations/types/cropAssociationTypes';
import {
  buildCircleShape,
  buildUnknownShape
} from '../../../fixtures/beds/buildBedShape';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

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
    panByPixels: vi.fn(),
    zoomAtPoint: vi.fn(),
    setMaxZoom: vi.fn()
  };
}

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

describe('LocationLayoutCanvas', () => {
  it('raises the zoom limit so a centimetre can span 20 pixels', () => {
    const viewport = buildViewport();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 2000 1500"
        label="Layout of Huerto"
        mode="read"
        viewport={viewport}
      />
    );

    expect(viewport.setMaxZoom).toHaveBeenLastCalledWith(50);
  });

  it('renders an accessible group with the provided label', () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout of Huerto"
        mode="read"
        viewport={buildViewport()}
      />
    );

    expect(
      screen.getByRole('graphics-document', { name: 'Layout of Huerto' })
    ).toBeInTheDocument();
  });

  it('draws one scaled polygon per placed bed respecting orientation', () => {
    const { container } = render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        viewport={buildViewport()}
      />
    );

    const polygons = container.querySelectorAll(
      '.location-layout-canvas__rect'
    );
    expect(polygons).toHaveLength(2);
    expect(polygons[0]?.getAttribute('points')).toBe('0,0 100,0 100,50 0,50');
  });

  it('draws the greenhouse layer before the first bed', () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        greenhouses={[
          {
            id: 'gh-1',
            name: 'Norte',
            width: 600,
            height: 300,
            position: { x: 0, y: 0 },
            rotation: 0
          }
        ]}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        viewport={buildViewport()}
      />
    );

    const layer = screen.getByRole('graphics-object', { name: 'Invernaderos' });
    const firstBed = screen.getByRole('button', { name: /Bancal Tomates/ });
    expect(
      layer.compareDocumentPosition(firstBed) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  describe('with a greenhouse and a bed in the same corner', () => {
    const FLOOR_FILL = 'url(#location-layout-floor-dots)';

    function renderGreenhouseCorner({ viewBox }: { viewBox: string }) {
      const { container } = render(
        <LocationLayoutCanvas
          beds={BEDS}
          greenhouses={[
            {
              id: 'gh-1',
              name: 'Norte',
              width: 600,
              height: 300,
              position: { x: 20, y: 10 },
              rotation: 15
            }
          ]}
          viewBox={viewBox}
          label="Layout"
          mode="read"
          viewport={buildViewport()}
          gridLayers={{
            sfg: true,
            intermediate: false,
            decimeters: false,
            fine: false
          }}
        />
      );
      return container;
    }

    it('repeats the greenhouse name in place, above the beds and below the grid', () => {
      const container = renderGreenhouseCorner({ viewBox: '0 0 800 800' });

      const button = screen.getByRole('button', { name: /Invernadero Norte/ });
      const name = screen
        .getAllByText('Norte')
        .find((text) => !button.contains(text));
      const bed = screen.getByRole('button', { name: /Bancal Lechugas/ });
      const grid = container.querySelector(
        '.location-layout-canvas__grid-overlay'
      );
      if (!name || !grid) throw new Error('name or grid not drawn');

      expect(
        bed.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(
        name.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(name.parentElement).toHaveAttribute(
        'transform',
        'translate(20 10) rotate(15)'
      );
      expect(name.closest('[aria-hidden="true"]')).toHaveAttribute(
        'pointer-events',
        'none'
      );
    });

    it('continues the floor dots inside the greenhouse', () => {
      const container = renderGreenhouseCorner({ viewBox: '0 0 800 800' });

      expect(
        container.querySelector(
          `[data-greenhouse-id="gh-1"] polygon[fill="${FLOOR_FILL}"]`
        )
      ).not.toBeNull();
    });

    it('draws no dots inside the greenhouse without a floor', () => {
      const container = renderGreenhouseCorner({ viewBox: '' });

      expect(
        screen.getByRole('button', { name: /Invernadero Norte/ })
      ).toBeInTheDocument();
      expect(
        container.querySelector(`polygon[fill="${FLOOR_FILL}"]`)
      ).toBeNull();
    });
  });

  it('shows each bed name', () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        viewport={buildViewport()}
      />
    );

    expect(screen.getByText('Tomates')).toBeInTheDocument();
    expect(screen.getByText('Lechugas')).toBeInTheDocument();
  });

  it('allows selecting beds in read mode without dragging them', () => {
    const onSelectBed = vi.fn();
    const onBedMove = vi.fn();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        viewport={buildViewport()}
        onSelectBed={onSelectBed}
        onBedMove={onBedMove}
      />
    );

    const bed = screen.getByRole('button', { name: /^Bancal Tomates,/ });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(bed, { pointerId: 1, clientX: 10, clientY: -4 });

    expect(onSelectBed).toHaveBeenCalledWith('bed-1');
    expect(onBedMove).not.toHaveBeenCalled();
  });

  it('exposes selectable draggable beds in position mode', () => {
    const onSelectBed = vi.fn();
    const onBedDragStart = vi.fn();
    const onBedDragMove = vi.fn();
    const onBedDragEnd = vi.fn();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="position"
        viewport={buildViewport()}
        onSelectBed={onSelectBed}
        onBedDragStart={onBedDragStart}
        onBedDragMove={onBedDragMove}
        onBedDragEnd={onBedDragEnd}
      />
    );

    const bed = screen.getByRole('button', { name: /^Bancal Tomates,/ });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(bed, { pointerId: 1, clientX: 10, clientY: -4 });
    fireEvent.pointerUp(bed, { pointerId: 1, clientX: 10, clientY: -4 });

    expect(onSelectBed).toHaveBeenCalledWith('bed-1');
    expect(onBedDragStart).toHaveBeenCalledWith('bed-1', expect.any(String));
    expect(onBedDragMove).toHaveBeenCalledWith(10, -4);
    expect(onBedDragEnd).toHaveBeenCalled();
  });

  it.each([
    [{ key: 'ArrowRight', shiftKey: false }, 5, 0],
    [{ key: 'ArrowUp', shiftKey: true }, 0, -25]
  ] as const)(
    'moves the selected bed on $0.key with shiftKey=$0.shiftKey',
    (eventInit, expectedDx, expectedDy) => {
      const onBedMove = vi.fn();

      render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="position"
          selectedId="bed-1"
          viewport={buildViewport()}
          onBedMove={onBedMove}
        />
      );

      const bed = screen.getByRole('button', { name: /^Bancal Tomates,/ });
      fireEvent.keyDown(bed, eventInit);

      expect(onBedMove).toHaveBeenCalledWith('bed-1', expectedDx, expectedDy);
    }
  );

  it.each([
    [']', 1],
    ['[', -1]
  ] as const)(
    'rotates the selected bed with "%s" key',
    (key, expectedDelta) => {
      const onBedRotate = vi.fn();

      render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="position"
          selectedId="bed-1"
          viewport={buildViewport()}
          onBedRotate={onBedRotate}
        />
      );

      const bed = screen.getByRole('button', { name: /^Bancal Tomates,/ });
      fireEvent.keyDown(bed, { key });

      expect(onBedRotate).toHaveBeenCalledWith('bed-1', expectedDelta);
    }
  );

  it('renders cardinal edge labels only for the selected bed when enabled', () => {
    const { container } = render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        selectedId="bed-1"
        northAngle={0}
        showCardinalOrientation={true}
        viewport={buildViewport()}
      />
    );

    const badges = container.querySelectorAll(
      '.layout-bed-cardinal-labels__badge'
    );
    expect(badges).toHaveLength(4);
  });

  it('does not render cardinal edge labels when no bed is selected', () => {
    const { container } = render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        selectedId={null}
        northAngle={0}
        showCardinalOrientation={true}
        viewport={buildViewport()}
      />
    );

    const badges = container.querySelectorAll(
      '.layout-bed-cardinal-labels__badge'
    );
    expect(badges).toHaveLength(0);
  });

  it('does not render cardinal edge labels when cardinal orientation is disabled even if a bed is selected', () => {
    const { container } = render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        selectedId="bed-1"
        northAngle={0}
        showCardinalOrientation={false}
        viewport={buildViewport()}
      />
    );

    const badges = container.querySelectorAll(
      '.layout-bed-cardinal-labels__badge'
    );
    expect(badges).toHaveLength(0);
  });

  describe('bed selection in planting mode', () => {
    const originalDOMPoint = globalThis.DOMPoint;

    beforeEach(() => {
      class IdentityDOMPoint {
        x: number;
        y: number;
        constructor(x = 0, y = 0) {
          this.x = x;
          this.y = y;
        }
        matrixTransform(): { x: number; y: number } {
          return { x: this.x, y: this.y };
        }
      }
      globalThis.DOMPoint = IdentityDOMPoint as unknown as typeof DOMPoint;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (SVGElement.prototype as any).getScreenCTM = () => ({
        inverse: () => ({})
      });
    });

    afterEach(() => {
      globalThis.DOMPoint = originalDOMPoint;
    });

    function tapSurface(x: number, y: number): void {
      const svg = screen.getByRole('graphics-document', { name: 'Layout' });
      fireEvent.pointerDown(svg, { pointerId: 1, clientX: x, clientY: y });
      fireEvent.pointerUp(svg, { pointerId: 1, clientX: x, clientY: y });
    }

    it('selects the bed under a tap in planting mode', () => {
      const onSelectBed = vi.fn();
      const onDeselect = vi.fn();

      render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="plants"
          selectedId={null}
          cropsByBed={new Map()}
          viewport={buildViewport()}
          onSelectBed={onSelectBed}
          onDeselect={onDeselect}
        />
      );

      tapSurface(10, 10);

      expect(onSelectBed).toHaveBeenCalledWith('bed-1');
      expect(onDeselect).not.toHaveBeenCalled();
    });

    it('deselects when tapping empty floor in planting mode', () => {
      const onSelectBed = vi.fn();
      const onDeselect = vi.fn();

      render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="plants"
          selectedId="bed-1"
          cropsByBed={new Map()}
          viewport={buildViewport()}
          onSelectBed={onSelectBed}
          onDeselect={onDeselect}
        />
      );

      tapSurface(350, 10);

      expect(onDeselect).toHaveBeenCalledTimes(1);
      expect(onSelectBed).not.toHaveBeenCalled();
    });

    it('switches the active bed when tapping another bed with the select tool', () => {
      const onSelectBed = vi.fn();

      render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="plants"
          selectedId="bed-1"
          toolMode="select"
          cropsByBed={new Map()}
          viewport={buildViewport()}
          onSelectBed={onSelectBed}
        />
      );

      tapSurface(210, 210);

      expect(onSelectBed).toHaveBeenCalledWith('bed-2');
    });
  });

  describe('crop pointer interaction in planting mode', () => {
    const originalDOMPoint = globalThis.DOMPoint;

    const cropNear = buildCropPlacementItem({
      id: 'crop-near',
      bedId: 'bed-1',
      commonName: 'Cerca',
      position: { x: 20, y: 20 }
    });
    const cropFar = buildCropPlacementItem({
      id: 'crop-far',
      bedId: 'bed-1',
      commonName: 'Lejos',
      position: { x: 80, y: 80 }
    });
    const cropsByBed = new Map<string, readonly CropPlacementItem[]>([
      ['bed-1', [cropNear, cropFar]]
    ]);

    beforeEach(() => {
      class IdentityDOMPoint {
        x: number;
        y: number;
        constructor(x = 0, y = 0) {
          this.x = x;
          this.y = y;
        }
        matrixTransform(): { x: number; y: number } {
          return { x: this.x, y: this.y };
        }
      }
      globalThis.DOMPoint = IdentityDOMPoint as unknown as typeof DOMPoint;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (SVGElement.prototype as any).getScreenCTM = () => ({
        inverse: () => ({})
      });
    });

    afterEach(() => {
      globalThis.DOMPoint = originalDOMPoint;
    });

    it('starts a stroke where the finger presses a crop with the brush', () => {
      const onBrushPointerDown = vi.fn();

      render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="plants"
          selectedId="bed-1"
          toolMode="brush"
          cropsByBed={cropsByBed}
          viewport={buildViewport()}
          onBrushPointerDown={onBrushPointerDown}
        />
      );

      fireEvent.pointerDown(screen.getByRole('button', { name: /Cerca/ }), {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 20,
        clientY: 20
      });

      expect(onBrushPointerDown).toHaveBeenCalledExactlyOnceWith({
        x: 20,
        y: 20
      });
    });

    it('does not start a stroke while the select tool is active', () => {
      const onBrushPointerDown = vi.fn();

      render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="plants"
          selectedId="bed-1"
          toolMode="select"
          cropsByBed={cropsByBed}
          viewport={buildViewport()}
          onBrushPointerDown={onBrushPointerDown}
        />
      );

      fireEvent.pointerDown(screen.getByRole('button', { name: /Cerca/ }), {
        pointerId: 1,
        pointerType: 'touch',
        clientX: 20,
        clientY: 20
      });

      expect(onBrushPointerDown).not.toHaveBeenCalled();
    });
  });

  describe('occupancy hint in position mode', () => {
    const occupiedCrop = buildCropPlacementItem({
      id: 'crop-occupied',
      bedId: 'bed-1',
      commonName: 'Berenjena',
      position: { x: 30, y: 25 }
    });
    const cropsByBed = new Map<string, readonly CropPlacementItem[]>([
      ['bed-1', [occupiedCrop]]
    ]);

    const associationLink: ActiveAssociationLink = {
      id: 'link-1',
      cropA: {
        id: 'crop-occupied',
        plantId: 'plant-a',
        bedId: 'bed-1',
        commonName: 'Berenjena',
        x: 30,
        y: 25,
        vitalRadius: 10
      },
      cropB: {
        id: 'crop-other',
        plantId: 'plant-b',
        bedId: 'bed-1',
        commonName: 'Albahaca',
        x: 60,
        y: 25,
        vitalRadius: 10
      },
      distanceCm: 30,
      effectiveReachCm: 100,
      scope: 'intra_bed',
      relations: [],
      visualPolarity: 'beneficial',
      isWarningPriority: false,
      midpoint: { x: 45, y: 25 }
    };

    it('shows a decorative crops layer so occupied beds are visible', () => {
      const { container } = render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="position"
          cropsByBed={cropsByBed}
          viewport={buildViewport()}
        />
      );

      const cropsLayer = container.querySelector(
        '.location-crops-layer--decorative'
      );
      expect(cropsLayer).toBeInTheDocument();
      expect(
        container.querySelector('.location-crops-layer__node')
      ).toBeInTheDocument();
    });

    it('does not expose crops as interactive buttons in position mode', () => {
      render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="position"
          cropsByBed={cropsByBed}
          viewport={buildViewport()}
        />
      );

      expect(
        screen.queryByRole('button', { name: /Berenjena/ })
      ).not.toBeInTheDocument();
    });

    it('hides plant association links in position mode', () => {
      const { container } = render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="position"
          cropsByBed={cropsByBed}
          associationLinks={[associationLink]}
          viewport={buildViewport()}
        />
      );

      expect(
        container.querySelector('.location-associations-layer')
      ).not.toBeInTheDocument();
    });

    it('still renders association links in read mode', () => {
      const { container } = render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Layout"
          mode="read"
          cropsByBed={cropsByBed}
          associationLinks={[associationLink]}
          viewport={buildViewport()}
        />
      );

      expect(
        container.querySelector('.location-associations-layer')
      ).toBeInTheDocument();
    });
  });
});

describe('LocationLayoutCanvas bed outlook action', () => {
  const TRIGGER = 'Acciones del bancal Tomates';

  async function openBedMenu(): Promise<HTMLElement> {
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: TRIGGER }));
    return screen.getByRole('menu');
  }

  it('offers only the bed outlook action from the menu in read mode', async () => {
    const onBedViewAnomalies = vi.fn();
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        selectedId="bed-1"
        viewport={buildViewport()}
        onBedViewAnomalies={onBedViewAnomalies}
        onBedEdit={vi.fn()}
      />
    );

    const menu = await openBedMenu();
    const items = within(menu).getAllByRole('menuitem');
    expect(items).toHaveLength(1);
    fireEvent.click(items[0]);

    expect(items[0]).toHaveAccessibleName(
      'Ver plagas y enfermedades de este bancal'
    );
    expect(onBedViewAnomalies).toHaveBeenCalledTimes(1);
  });

  it('offers the bed outlook action alongside editing actions in position mode', async () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="position"
        selectedId="bed-1"
        viewport={buildViewport()}
        onBedRotate={vi.fn()}
        onBedViewAnomalies={vi.fn()}
      />
    );

    const menu = await openBedMenu();

    expect(
      within(menu).getByRole('menuitem', { name: 'Rotar bancal' })
    ).toBeInTheDocument();
    expect(
      within(menu).getByRole('menuitem', {
        name: 'Ver plagas y enfermedades de este bancal'
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('toolbar', { name: 'Acciones de selección' })
    ).not.toBeInTheDocument();
  });

  it('hides the bed menu trigger in read mode without an outlook action', () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="read"
        selectedId="bed-1"
        viewport={buildViewport()}
      />
    );

    expect(
      screen.queryByRole('button', { name: TRIGGER })
    ).not.toBeInTheDocument();
  });

  it('keeps Escape inside the menu away from the layout shortcuts', async () => {
    const layoutShortcut = vi.fn();
    window.addEventListener('keydown', layoutShortcut);
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="position"
        selectedId="bed-1"
        viewport={buildViewport()}
        onBedEdit={vi.fn()}
      />
    );
    const user = userEvent.setup();
    await openBedMenu();

    await user.keyboard('{Escape}');
    window.removeEventListener('keydown', layoutShortcut);

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(layoutShortcut).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: /^Bancal Tomates,/ })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('lets the R shortcut reach the layout while the menu is closed', async () => {
    const layoutShortcut = vi.fn();
    window.addEventListener('keydown', layoutShortcut);
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode="position"
        selectedId="bed-1"
        viewport={buildViewport()}
        onBedRotate={vi.fn()}
      />
    );
    screen.getByRole('button', { name: TRIGGER }).focus();

    await userEvent.setup().keyboard('r');
    window.removeEventListener('keydown', layoutShortcut);

    expect(layoutShortcut).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'r' })
    );
  });

  describe('bed shapes', () => {
    const ROUND: ResolvedBed = {
      id: 'bed-round',
      name: 'Aromáticas',
      width: 60,
      height: 60,
      shape: buildCircleShape(),
      position: { x: 100, y: 120 },
      rotation: 30
    };
    const UNKNOWN: ResolvedBed = {
      id: 'bed-unknown',
      name: 'Poligonal',
      width: 90,
      height: 40,
      shape: buildUnknownShape(),
      position: { x: 10, y: 20 },
      rotation: 30
    };

    function renderShapes(selectedId: string | null = null) {
      return render(
        <LocationLayoutCanvas
          beds={[ROUND, UNKNOWN]}
          viewBox="0 0 400 400"
          label="Layout"
          mode="read"
          selectedId={selectedId}
          northAngle={0}
          showCardinalOrientation
          viewport={buildViewport()}
        />
      );
    }

    function bedGroup(container: HTMLElement, id: string): Element {
      const group = container.querySelector(`[data-bed-id="${id}"]`);
      expect(group).not.toBeNull();
      return group as Element;
    }

    it('draws a round bed as an unrotated circle of half its width', () => {
      const { container } = renderShapes();
      const group = bedGroup(container, 'bed-round');

      const outline = group.querySelector(
        'circle.location-layout-canvas__rect'
      );
      const hit = group.querySelector('circle.location-layout-canvas__bed-hit');

      expect(outline?.getAttribute('r')).toBe('30');
      expect(outline?.getAttribute('cx')).toBe('30');
      expect(outline?.getAttribute('cy')).toBe('30');
      expect(hit).not.toBeNull();
      expect(group.querySelector('polygon')).toBeNull();
      expect(outline?.parentElement?.getAttribute('transform')).toBe(
        'translate(100 120) rotate(0)'
      );
    });

    it('describes a round bed by its diameter', () => {
      renderShapes();

      expect(
        screen.getByRole('button', {
          name: 'Bancal Aromáticas, redondo de 60 centímetros de diámetro'
        })
      ).toBeInTheDocument();
    });

    it('draws an unknown shape as its rotated rectangle', () => {
      const { container } = renderShapes();
      const group = bedGroup(container, 'bed-unknown');

      const outline = group.querySelector(
        'polygon.location-layout-canvas__rect'
      );

      expect(outline?.getAttribute('points')).toBe('0,0 90,0 90,40 0,40');
      expect(outline?.parentElement?.getAttribute('transform')).toBe(
        'translate(10 20) rotate(30)'
      );
    });

    it('orients the cardinal labels of a round bed without rotation', () => {
      const { container } = renderShapes('bed-round');

      const labels = container.querySelector(
        '.location-layout-canvas__cardinal-labels'
      );

      expect(labels?.getAttribute('transform')).toBe(
        'translate(100 120) rotate(0)'
      );
    });

    it.each([
      ['does not offer', ROUND.id, 0],
      ['offers', UNKNOWN.id, 1]
    ])(
      '%s the rotate action for the selected bed %s',
      async (_, selectedId, expected) => {
        render(
          <LocationLayoutCanvas
            beds={[ROUND, UNKNOWN]}
            viewBox="0 0 400 400"
            label="Layout"
            mode="position"
            selectedId={selectedId}
            viewport={buildViewport()}
            onBedEdit={vi.fn()}
          />
        );

        await userEvent
          .setup()
          .click(screen.getByRole('button', { name: /^Acciones del bancal/ }));

        expect(
          screen.getByRole('menuitem', { name: /Editar bancal/i })
        ).toBeInTheDocument();
        expect(
          screen.queryAllByRole('menuitem', { name: /Rotar bancal/i })
        ).toHaveLength(expected);
      }
    );

    it('marks overlapping beds', () => {
      const { container } = render(
        <LocationLayoutCanvas
          beds={[ROUND, UNKNOWN]}
          overlappingBedIds={['bed-round']}
          viewBox="0 0 400 400"
          label="Layout"
          mode="position"
          viewport={buildViewport()}
        />
      );

      expect(bedGroup(container, 'bed-round')).toHaveClass(
        'location-layout-canvas__bed--overlapping'
      );
      expect(bedGroup(container, 'bed-unknown')).not.toHaveClass(
        'location-layout-canvas__bed--overlapping'
      );
    });
  });
});

describe('LocationLayoutCanvas unplaced crops count', () => {
  it('adds the unplaced crops count to the bed label in view mode', () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 2000 1500"
        label="Layout of Huerto"
        mode="read"
        viewport={buildViewport()}
        unplacedCountByBed={new Map([[BEDS[0].id, 2]])}
      />
    );

    expect(
      screen.getByRole('button', { name: /· 2 sin sitio$/ })
    ).toBeInTheDocument();
  });

  it('keeps the bed label without unplaced crops', () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 2000 1500"
        label="Layout of Huerto"
        mode="read"
        viewport={buildViewport()}
        unplacedCountByBed={new Map([[BEDS[0].id, 0]])}
      />
    );

    expect(
      screen.queryByRole('button', { name: /sin sitio/ })
    ).not.toBeInTheDocument();
  });
});

describe('LocationLayoutCanvas transplant placement', () => {
  it('paints the transplant layer on the destination bed', () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 2000 1500"
        label="Layout of Huerto"
        mode="read"
        viewport={buildViewport()}
        transplantPlacement={{
          bed: BEDS[1],
          placed: [
            {
              id: 'c1',
              position: { x: 10, y: 10 },
              vitalRadius: 5,
              hasConflict: true
            },
            {
              id: 'c2',
              position: { x: 40, y: 30 },
              vitalRadius: 5,
              hasConflict: false
            }
          ],
          directrix: null,
          candidates: []
        }}
      />
    );

    const layer = screen.getByTestId('transplant-placement-layer');
    expect(layer).toHaveAttribute('transform', 'translate(200 200) rotate(0)');
    const crops = layer.querySelectorAll('.transplant-placement-layer__crop');
    expect([...crops].map((crop) => crop.getAttribute('transform'))).toEqual([
      'translate(10 10)',
      'translate(40 30)'
    ]);
    expect(
      [...crops].map((crop) =>
        crop.classList.contains('transplant-placement-layer__crop--conflict')
      )
    ).toEqual([true, false]);
  });

  it('previews the crops left to place along the gesture', () => {
    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 2000 1500"
        label="Layout of Huerto"
        mode="read"
        viewport={buildViewport()}
        transplantPlacement={{
          bed: BEDS[1],
          placed: [],
          directrix: {
            start: { x: 10, y: 10 },
            end: { x: 40, y: 10 },
            lengthCm: 30,
            unitVector: { x: 1, y: 0 },
            normalVector: { x: 0, y: 1 }
          },
          candidates: [
            {
              position: { x: 25, y: 10 },
              vitalRadius: 5,
              isValid: true,
              rowIndex: 0,
              itemIndex: 0
            }
          ]
        }}
      />
    );

    const layer = screen.getByTestId('transplant-placement-layer');
    const circles = layer.querySelectorAll(
      '.bed-brush-preview-layer__vital-circle'
    );
    expect(
      [...circles].map((circle) => [
        circle.getAttribute('cx'),
        circle.getAttribute('cy')
      ])
    ).toEqual([['25', '10']]);
  });
});
