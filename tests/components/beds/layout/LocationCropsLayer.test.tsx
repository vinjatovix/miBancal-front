import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationCropsLayer from '../../../../src/components/beds/layout/LocationCropsLayer';
import type { ResolvedBed } from '../../../../src/components/beds/layout/utils/layoutTypes';
import type {
  CropGrowthStatusView,
  CropPlacementItem
} from '../../../../src/types/PlantInstance/plantPlacementTypes';
import '../../../../src/i18n/messages/beds';
import '../../../../src/i18n/messages/seeds';

function buildCrop(
  overrides: Partial<CropPlacementItem> = {}
): CropPlacementItem {
  return {
    id: 'crop-1',
    bedId: 'bed-1',
    plantId: 'plant-1',
    commonName: 'Tomate',
    position: { x: 60, y: 40 },
    vitalRadius: 25,
    growthStatus: 'planted',
    version: 1,
    ...overrides
  };
}

function renderLayer(
  beds: readonly ResolvedBed[],
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>
) {
  return render(
    <svg>
      <LocationCropsLayer pxPerCm={10} beds={beds} cropsByBed={cropsByBed} />
    </svg>
  );
}

describe('LocationCropsLayer', () => {
  it('places a crop in the bed-local frame when width is the long side', () => {
    const bed: ResolvedBed = {
      id: 'bed-1',
      name: 'Tomates',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 10, y: 20 },
      rotation: 30
    };
    const { container } = renderLayer(
      [bed],
      new Map([['bed-1', [buildCrop()]]])
    );

    const bedGroup = container.querySelector('.location-crops-layer > g');
    expect(bedGroup?.getAttribute('transform')).toBe(
      'translate(10 20) rotate(30)'
    );
    const node = container.querySelector('.location-crops-layer__node');
    expect(node?.getAttribute('transform')).toBe('translate(60 40)');
    expect(
      container
        .querySelector('.location-crops-layer__radius')
        ?.getAttribute('r')
    ).toBe('25');
  });

  it('places a crop at its bed-local coordinates when height is the long side', () => {
    const bed: ResolvedBed = {
      id: 'bed-1',
      name: 'Tomates',
      width: 50,
      height: 100,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0
    };
    const { container } = renderLayer(
      [bed],
      new Map([['bed-1', [buildCrop()]]])
    );

    const node = container.querySelector('.location-crops-layer__node');
    expect(node?.getAttribute('transform')).toBe('translate(60 40)');
  });

  it('renders nothing for beds without crops', () => {
    const bed: ResolvedBed = {
      id: 'bed-1',
      name: 'Tomates',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0
    };
    const { container } = renderLayer([bed], new Map());

    expect(container.querySelector('.location-crops-layer__node')).toBeNull();
  });

  it('calls onInspectCrop with the crop id when the node is clicked', () => {
    const bed: ResolvedBed = {
      id: 'bed-1',
      name: 'Tomates',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0
    };
    const onInspectCrop = vi.fn();
    const { container } = render(
      <svg>
        <LocationCropsLayer
          pxPerCm={10}
          beds={[bed]}
          cropsByBed={new Map([['bed-1', [buildCrop({ id: 'crop-42' })]]])}
          onInspectCrop={onInspectCrop}
        />
      </svg>
    );

    const node = container.querySelector('.location-crops-layer__node');
    expect(node).not.toBeNull();
    fireEvent.click(node as Element);

    expect(onInspectCrop).toHaveBeenCalledWith('crop-42');
  });

  it('calls onInspectCrop and onSelectCrop with the first seed id when hole mark is clicked in seedbed', () => {
    const seedbedBed: ResolvedBed = {
      id: 'bed-seedbed',
      name: 'Semillero',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0,
      bedType: 'seedbed'
    };
    const onInspectCrop = vi.fn();
    const onSelectCrop = vi.fn();
    const holeCrops = [
      buildCrop({
        id: 's1',
        bedId: 'bed-seedbed',
        holeId: 'h1',
        position: { x: 20, y: 20 }
      }),
      buildCrop({
        id: 's2',
        bedId: 'bed-seedbed',
        holeId: 'h1',
        position: { x: 20.2, y: 20 }
      })
    ];

    const { container } = render(
      <svg>
        <LocationCropsLayer
          pxPerCm={10}
          beds={[seedbedBed]}
          cropsByBed={new Map([['bed-seedbed', holeCrops]])}
          onInspectCrop={onInspectCrop}
          onSelectCrop={onSelectCrop}
        />
      </svg>
    );

    const mark = container.querySelector('.hole-mark-node');
    expect(mark).not.toBeNull();
    fireEvent.click(mark as Element);

    expect(onInspectCrop).toHaveBeenCalledWith('s1');
    expect(onSelectCrop).toHaveBeenCalledWith('s1');
  });

  it('draws the hole mark in view mode at 3 cm whatever the vital radius', () => {
    const seedbedBed: ResolvedBed = {
      id: 'bed-seedbed',
      name: 'Semillero',
      width: 40,
      height: 30,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0,
      bedType: 'seedbed'
    };
    const holeCrop = buildCrop({
      id: 's1',
      bedId: 'bed-seedbed',
      holeId: 'h1',
      position: { x: 10, y: 10 },
      vitalRadius: 20
    });

    const { container } = renderLayer(
      [seedbedBed],
      new Map([['bed-seedbed', [holeCrop]]])
    );

    expect(
      container.querySelector('.hole-mark-node__circle')?.getAttribute('r')
    ).toBe('1.5');
  });

  it('keeps drawing a loose plant with its hit and vital circles', () => {
    const bed: ResolvedBed = {
      id: 'bed-1',
      name: 'Tomates',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0,
      bedType: 'seedbed'
    };

    const { container } = renderLayer(
      [bed],
      new Map([['bed-1', [buildCrop({ vitalRadius: 5 })]]])
    );

    expect(
      container.querySelector('.location-crops-layer__hit')?.getAttribute('r')
    ).toBe('8');
    expect(
      container
        .querySelector('.location-crops-layer__radius')
        ?.getAttribute('r')
    ).toBe('5');
    expect(container.querySelector('.hole-mark-node')).toBeNull();
  });

  it('renders a decorative layer hidden from accessibility when decorative is true', () => {
    const bed: ResolvedBed = {
      id: 'bed-1',
      name: 'Tomates',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0
    };

    const { container } = render(
      <svg>
        <LocationCropsLayer
          pxPerCm={10}
          beds={[bed]}
          cropsByBed={new Map([['bed-1', [buildCrop()]]])}
          decorative
        />
      </svg>
    );

    const layer = container.querySelector('.location-crops-layer');
    expect(layer).toHaveClass('location-crops-layer--decorative');
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(layer).not.toHaveAttribute('role');
  });

  it('does not trigger crop callbacks when clicked in decorative mode', () => {
    const bed: ResolvedBed = {
      id: 'bed-1',
      name: 'Tomates',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0
    };
    const onInspectCrop = vi.fn();
    const { container } = render(
      <svg>
        <LocationCropsLayer
          pxPerCm={10}
          beds={[bed]}
          cropsByBed={new Map([['bed-1', [buildCrop({ id: 'crop-42' })]]])}
          decorative
          onInspectCrop={onInspectCrop}
        />
      </svg>
    );

    const node = container.querySelector('.location-crops-layer__node');
    expect(node).not.toBeNull();
    fireEvent.click(node as Element);

    expect(onInspectCrop).not.toHaveBeenCalled();
  });

  describe('growth status', () => {
    const statusBed: ResolvedBed = {
      id: 'bed-1',
      name: 'Tomates',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0
    };

    function renderCropWithStatus(
      growthStatus: CropGrowthStatusView,
      onCropHoverEnter = vi.fn()
    ) {
      render(
        <svg>
          <LocationCropsLayer
            pxPerCm={10}
            beds={[statusBed]}
            cropsByBed={new Map([['bed-1', [buildCrop({ growthStatus })]]])}
            hoverHandlers={{
              onCropHoverEnter,
              onCropHoverMove: vi.fn(),
              onCropHoverLeave: vi.fn()
            }}
          />
        </svg>
      );
      return screen.getByRole('button');
    }

    it.each<[CropGrowthStatusView, string]>([
      ['harvested', 'Cosechado (cultivo terminado)'],
      ['dead', 'Muerto'],
      ['unknown', 'No disponible']
    ])(
      'marks a %s crop with its node class and names the status',
      (growthStatus, statusName) => {
        const node = renderCropWithStatus(growthStatus);

        expect(node).toHaveClass(`location-crops-layer__node--${growthStatus}`);
        expect(node).toHaveAccessibleName(
          `Tomate, ${statusName}, en 60, 40 centímetros`
        );
      }
    );

    it('draws a hollow ring at the centre of a harvested crop', () => {
      const node = renderCropWithStatus('harvested');

      expect(
        node.querySelector('.location-crops-layer__harvested-mark')
      ).toHaveAttribute('aria-hidden', 'true');
      expect(node.querySelector('.location-crops-layer__center')).toBeNull();
    });

    it('draws a cross of two lines at the centre of a dead crop', () => {
      const node = renderCropWithStatus('dead');

      const mark = node.querySelector('.location-crops-layer__dead-mark');
      expect(mark).toHaveAttribute('aria-hidden', 'true');
      expect(mark?.querySelectorAll('line')).toHaveLength(2);
      expect(node.querySelector('.location-crops-layer__center')).toBeNull();
    });

    it('keeps the centre dot of an unknown crop', () => {
      const node = renderCropWithStatus('unknown');

      expect(
        node.querySelector('.location-crops-layer__center')
      ).toBeInTheDocument();
    });

    it.each([
      ['dead', 'Tomate · Muerto, sigue ocupando sitio'],
      ['harvested', 'Tomate · Cosechado, sigue ocupando sitio']
    ] as const)(
      'shows the status of a %s crop in the hover tooltip',
      (growthStatus, text) => {
        const onCropHoverEnter = vi.fn();
        const node = renderCropWithStatus(growthStatus, onCropHoverEnter);

        fireEvent.pointerEnter(node);

        expect(onCropHoverEnter).toHaveBeenCalledWith(
          'crop-1',
          text,
          expect.anything()
        );
      }
    );

    it('leaves a living crop with its regular class and label', () => {
      const node = renderCropWithStatus('growing');

      expect(node.getAttribute('class')).toBe('location-crops-layer__node');
      expect(node).toHaveAccessibleName('Tomate en 60, 40 centímetros');
      expect(
        node.querySelector('.location-crops-layer__center')
      ).toBeInTheDocument();
    });

    it('shows only the name in the hover tooltip of a living crop', () => {
      const onCropHoverEnter = vi.fn();
      const node = renderCropWithStatus('growing', onCropHoverEnter);

      fireEvent.pointerEnter(node);

      expect(onCropHoverEnter).toHaveBeenCalledWith(
        'crop-1',
        'Tomate',
        expect.anything()
      );
    });
  });

  describe('planned crops', () => {
    const bed: ResolvedBed = {
      id: 'bed-1',
      name: 'Semillero',
      width: 100,
      height: 50,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0,
      bedType: 'seedbed'
    };
    const IN_MARCH = '2027-03-03';

    function renderPlanned(crops: readonly CropPlacementItem[]) {
      const onCropHoverEnter = vi.fn();
      render(
        <svg>
          <LocationCropsLayer
            pxPerCm={10}
            beds={[bed]}
            cropsByBed={new Map([['bed-1', crops]])}
            hoverHandlers={{
              onCropHoverEnter,
              onCropHoverMove: vi.fn(),
              onCropHoverLeave: vi.fn()
            }}
          />
        </svg>
      );
      return { node: screen.getByRole('button'), onCropHoverEnter };
    }

    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2027, 2, 2, 23, 59));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('shows the name and the day in the hover tooltip', () => {
      const { node, onCropHoverEnter } = renderPlanned([
        buildCrop({ enteredAt: IN_MARCH })
      ]);

      fireEvent.pointerEnter(node);

      expect(onCropHoverEnter).toHaveBeenCalledWith(
        'crop-1',
        'Tomate · Prevista para el 3 de marzo',
        expect.anything()
      );
    });

    it('shows the day of a planned hole in the hover tooltip', () => {
      const { node, onCropHoverEnter } = renderPlanned([
        buildCrop({ enteredAt: IN_MARCH, holeId: 'hole-1' })
      ]);

      fireEvent.pointerEnter(node);

      expect(node).toHaveClass('planned-crop-node');
      expect(onCropHoverEnter).toHaveBeenCalledWith(
        'crop-1',
        'Tomate · Golpe de 1 semilla. Prevista para el 3 de marzo',
        expect.anything()
      );
    });

    it('draws the crop as any other when its day arrives', () => {
      const { node } = renderPlanned([buildCrop({ enteredAt: IN_MARCH })]);
      expect(node).toHaveClass('planned-crop-node');

      act(() => {
        vi.advanceTimersByTime(2 * 60 * 1000);
      });

      expect(node).not.toHaveClass('planned-crop-node');
      expect(node).toHaveAccessibleName('Tomate en 60, 40 centímetros');
    });
  });
});
