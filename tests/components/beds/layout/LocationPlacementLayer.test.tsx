import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import LocationPlacementLayer from '../../../../src/components/beds/layout/LocationPlacementLayer';
import type { ResolvedBed } from '../../../../src/components/beds/layout/utils/layoutTypes';
import type {
  CropGrowthStatusView,
  CropPlacementItem
} from '../../../../src/types/PlantInstance/plantPlacementTypes';
import '../../../../src/i18n/messages/beds';
import '../../../../src/i18n/messages/seeds';

const bed: ResolvedBed = {
  id: 'bed-1',
  name: 'B1',
  width: 90,
  height: 600,
  shape: { kind: 'rectangle' },
  position: { x: 10, y: 20 },
  rotation: 90
};

const crop: CropPlacementItem = {
  id: 'crop-1',
  bedId: 'bed-1',
  plantId: 'plant-1',
  commonName: 'Acedera',
  position: { x: 45, y: 300 },
  vitalRadius: 12.5,
  growthStatus: 'planted',
  version: 1
};

function renderLayer(
  props: Partial<React.ComponentProps<typeof LocationPlacementLayer>> = {}
) {
  return render(
    <svg>
      <LocationPlacementLayer
        pxPerCm={10}
        beds={[bed]}
        cropsByBed={new Map([['bed-1', [crop]]])}
        selectedCropId={null}
        preview={null}
        onSelectCrop={vi.fn()}
        onCropPointerDown={vi.fn()}
        onCropPointerMove={vi.fn()}
        onCropPointerUp={vi.fn()}
        {...props}
      />
    </svg>
  );
}

describe('LocationPlacementLayer', () => {
  it('renders each crop at its bed-local position', () => {
    const { container } = renderLayer();
    const node = container.querySelector('.location-placement-layer__node');
    expect(node?.getAttribute('transform')).toBe('translate(45 300)');
  });

  it('selects a crop on click without bubbling to the canvas', () => {
    const onSelectCrop = vi.fn();
    const { getByRole } = renderLayer({ onSelectCrop });
    fireEvent.click(getByRole('button'));
    expect(onSelectCrop).toHaveBeenCalledWith('crop-1');
  });

  it('marks the selected crop node', () => {
    const { container } = renderLayer({ selectedCropId: 'crop-1' });
    expect(
      container.querySelector('.location-placement-layer__node--selected')
    ).toBeInTheDocument();
  });

  it('marks every crop of a multi-selection with the group modifier', () => {
    const secondCrop: CropPlacementItem = {
      ...crop,
      id: 'crop-2',
      position: { x: 60, y: 320 }
    };
    const { container } = renderLayer({
      cropsByBed: new Map([['bed-1', [crop, secondCrop]]]),
      selectedCropId: null,
      selectedCropIds: new Set(['crop-1', 'crop-2'])
    });

    const groupNodes = container.querySelectorAll(
      '.location-placement-layer__node--group'
    );

    expect(groupNodes).toHaveLength(2);
  });

  it('keeps the single selected crop out of the group modifier', () => {
    const { container } = renderLayer({
      selectedCropId: 'crop-1',
      selectedCropIds: new Set(['crop-1'])
    });

    const selectedNode = container.querySelector(
      '.location-placement-layer__node--selected'
    );

    expect(
      selectedNode?.classList.contains('location-placement-layer__node--group')
    ).toBe(false);
  });

  it('renders an invalid preview with the collision modifier', () => {
    const { container } = renderLayer({
      preview: {
        bedId: 'bed-1',
        local: { x: 20, y: 100 },
        vitalRadius: 12.5,
        commonName: 'Acedera',
        hasCollision: true,
        isOutOfBounds: false
      }
    });
    expect(
      container.querySelector('.location-placement-layer__preview--collision')
    ).toBeInTheDocument();
  });

  it('only renders bounding box on the bed matching boundingBoxBedId', () => {
    const secondBed: ResolvedBed = {
      id: 'bed-2',
      name: 'B2',
      width: 90,
      height: 600,
      shape: { kind: 'rectangle' },
      position: { x: 200, y: 20 },
      rotation: 0
    };
    const boundingBox = {
      minX: 10,
      minY: 10,
      maxX: 50,
      maxY: 50,
      width: 40,
      height: 40,
      center: { x: 30, y: 30 },
      count: 1
    };

    const { container } = renderLayer({
      beds: [bed, secondBed],
      cropsByBed: new Map([
        ['bed-1', [crop]],
        ['bed-2', []]
      ]),
      boundingBox,
      boundingBoxBedId: 'bed-1'
    });

    const bed1Group = container.querySelector(
      '[transform*="translate(10 20)"]'
    );

    const boundingBoxes = container.querySelectorAll(
      '.bed-selection-bounding-box'
    );
    expect(boundingBoxes).toHaveLength(1);
    expect(
      bed1Group?.querySelector('.bed-selection-bounding-box')
    ).toBeInTheDocument();
  });

  it('does not render bounding box when boundingBoxBedId is null', () => {
    const boundingBox = {
      minX: 10,
      minY: 10,
      maxX: 50,
      maxY: 50,
      width: 40,
      height: 40,
      center: { x: 30, y: 30 },
      count: 1
    };

    const { container } = renderLayer({
      boundingBox,
      boundingBoxBedId: null
    });

    expect(container.querySelector('.bed-selection-bounding-box')).toBeNull();
  });

  describe('growth status', () => {
    function renderCropWithStatus(
      overrides: Partial<CropPlacementItem>,
      selectedCropId: string | null = null
    ) {
      const { getByRole } = renderLayer({
        cropsByBed: new Map([['bed-1', [{ ...crop, ...overrides }]]]),
        selectedCropId
      });
      return getByRole('button');
    }

    it.each<[CropGrowthStatusView, string]>([
      ['harvested', 'Cosechado (cultivo terminado)'],
      ['dead', 'Muerto'],
      ['unknown', 'No disponible']
    ])(
      'marks a %s crop with its node class and names the status',
      (growthStatus, statusName) => {
        const node = renderCropWithStatus({ growthStatus });

        expect(node).toHaveClass(
          `location-placement-layer__node--${growthStatus}`
        );
        expect(node).toHaveAccessibleName(
          `Acedera, ${statusName}, en 45, 300 centímetros`
        );
      }
    );

    it('draws a hollow ring at the centre of a harvested crop', () => {
      const node = renderCropWithStatus({ growthStatus: 'harvested' });

      expect(
        node.querySelector('.location-placement-layer__harvested-mark')
      ).toHaveAttribute('aria-hidden', 'true');
      expect(
        node.querySelector('.location-placement-layer__center')
      ).toBeNull();
    });

    it('draws a cross of two lines at the centre of a dead crop', () => {
      const node = renderCropWithStatus({ growthStatus: 'dead' });

      const mark = node.querySelector('.location-placement-layer__dead-mark');
      expect(mark).toHaveAttribute('aria-hidden', 'true');
      expect(mark?.querySelectorAll('line')).toHaveLength(2);
    });

    it('keeps the selection class on a selected final crop', () => {
      const node = renderCropWithStatus(
        { growthStatus: 'harvested' },
        'crop-1'
      );

      expect(node).toHaveClass('location-placement-layer__node--harvested');
      expect(node).toHaveClass('location-placement-layer__node--selected');
    });

    it('adds the status and the conflict marks to a dead crop that prevents saving', () => {
      const node = renderCropWithStatus({
        growthStatus: 'dead',
        saveConflict: 'offending'
      });

      expect(node).toHaveClass('location-placement-layer__node--dead');
      expect(node).toHaveClass('location-placement-layer__node--conflict');
      expect(node).toHaveAccessibleName(
        'Acedera, Muerto, en 45, 300 centímetros, impide guardar'
      );
    });

    it('leaves a living crop with its regular class and label', () => {
      const node = renderCropWithStatus({ growthStatus: 'seeded' });

      expect(node.getAttribute('class')).toBe('location-placement-layer__node');
      expect(node).toHaveAccessibleName('Acedera en 45, 300 centímetros');
    });
  });

  it('places the crops of a round bed without its stored rotation', () => {
    const round: ResolvedBed = {
      ...bed,
      shape: { kind: 'circle' },
      width: 60,
      height: 60,
      rotation: 30
    };
    const { container } = renderLayer({ beds: [round] });

    expect(
      container.querySelector('[transform="translate(10 20) rotate(0)"]')
    ).not.toBeNull();
    expect(container.querySelector('[transform*="rotate(30)"]')).toBeNull();
  });

  it.each([
    ['seedbed', 0],
    ['in_ground', 1]
  ] as const)(
    'draws the spacing ring of the preview in a %s bed %i times',
    (bedType, rings) => {
      const { container } = renderLayer({
        beds: [{ ...bed, bedType }],
        preview: {
          bedId: 'bed-1',
          local: { x: 20, y: 20 },
          vitalRadius: 15,
          commonName: 'Lechuga',
          hasCollision: false,
          isOutOfBounds: false
        }
      });
      const preview = container.querySelector(
        '.location-placement-layer__preview'
      );

      expect(
        preview?.querySelectorAll('.location-placement-layer__radius')
      ).toHaveLength(rings);
      expect(
        preview?.querySelector('.location-placement-layer__center')
      ).not.toBeNull();
    }
  );

  it('renders a single hole mark button with «3» in a seedbed for 3 crops sharing a holeId', () => {
    const seedbedBed: ResolvedBed = {
      ...bed,
      id: 'seedbed-1',
      bedType: 'seedbed'
    };
    const holeCrops: CropPlacementItem[] = [
      {
        ...crop,
        id: 's1',
        bedId: 'seedbed-1',
        holeId: 'hole-1',
        position: { x: 40, y: 40 }
      },
      {
        ...crop,
        id: 's2',
        bedId: 'seedbed-1',
        holeId: 'hole-1',
        position: { x: 40.2, y: 40 }
      },
      {
        ...crop,
        id: 's3',
        bedId: 'seedbed-1',
        holeId: 'hole-1',
        position: { x: 40.1, y: 40.2 }
      }
    ];

    const { container } = renderLayer({
      beds: [seedbedBed],
      cropsByBed: new Map([['seedbed-1', holeCrops]])
    });

    const buttons = container.querySelectorAll('.hole-mark-node');
    expect(buttons).toHaveLength(1);
    expect(
      buttons[0].querySelector('.hole-mark-node__count')?.textContent
    ).toBe('3');
  });

  it('renders 3 separate nodes in another bed type even if crops have holeId', () => {
    const inGroundBed: ResolvedBed = {
      ...bed,
      id: 'ground-1',
      bedType: 'in_ground'
    };
    const holeCrops: CropPlacementItem[] = [
      {
        ...crop,
        id: 's1',
        bedId: 'ground-1',
        holeId: 'hole-1',
        position: { x: 40, y: 40 }
      },
      {
        ...crop,
        id: 's2',
        bedId: 'ground-1',
        holeId: 'hole-1',
        position: { x: 40.2, y: 40 }
      },
      {
        ...crop,
        id: 's3',
        bedId: 'ground-1',
        holeId: 'hole-1',
        position: { x: 40.1, y: 40.2 }
      }
    ];

    const { container } = renderLayer({
      beds: [inGroundBed],
      cropsByBed: new Map([['ground-1', holeCrops]])
    });

    const holeMarks = container.querySelectorAll('.hole-mark-node');
    expect(holeMarks).toHaveLength(0);
    const standardNodes = container.querySelectorAll(
      '.location-placement-layer__node'
    );
    expect(standardNodes).toHaveLength(3);
  });

  it('gives each of two holes 4 cm apart its own side of the hit area', () => {
    const seedbedBed: ResolvedBed = {
      ...bed,
      id: 'seedbed-1',
      rotation: 0,
      bedType: 'seedbed'
    };
    const first = { x: 20, y: 20 };
    const second = { x: 24, y: 20 };
    const holeCrops: CropPlacementItem[] = [
      {
        ...crop,
        id: 'h1',
        bedId: 'seedbed-1',
        holeId: 'hole-1',
        position: first
      },
      {
        ...crop,
        id: 'h2',
        bedId: 'seedbed-1',
        holeId: 'hole-2',
        position: second
      }
    ];

    const { container } = renderLayer({
      beds: [seedbedBed],
      cropsByBed: new Map([['seedbed-1', holeCrops]]),
      pxPerCm: 1
    });

    const marks = container.querySelectorAll('.hole-mark-node');
    const firstMark = [...marks].find(
      (mark) => mark.getAttribute('transform') === 'translate(20 20)'
    );
    const points = (
      firstMark
        ?.querySelector('polygon.hole-mark-node__hit')
        ?.getAttribute('points') ?? ''
    )
      .split(' ')
      .map((pair) => pair.split(',').map(Number))
      .map(([x, y]) => ({ x: first.x + x, y: first.y + y }));

    expect(points.length).toBeGreaterThan(2);
    for (const point of points) {
      expect(
        Math.hypot(point.x - first.x, point.y - first.y)
      ).toBeLessThanOrEqual(
        Math.hypot(point.x - second.x, point.y - second.y) + 1e-9
      );
    }
  });

  describe('hole hit area while sowing', () => {
    const seedbed: ResolvedBed = {
      ...bed,
      id: 'seedbed-1',
      rotation: 0,
      bedType: 'seedbed'
    };
    const holeCrop: CropPlacementItem = {
      ...crop,
      id: 'h1',
      bedId: 'seedbed-1',
      holeId: 'hole-1',
      position: { x: 20, y: 20 }
    };

    function hitReach(isSowing: boolean): number {
      const { container } = renderLayer({
        beds: [seedbed],
        cropsByBed: new Map([['seedbed-1', [holeCrop]]]),
        pxPerCm: 1,
        isSowing
      });
      const points = (
        container
          .querySelector('polygon.hole-mark-node__hit')
          ?.getAttribute('points') ?? ''
      )
        .split(' ')
        .map((pair) => pair.split(',').map(Number));
      return Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
    }

    it('shrinks the hit area to the drawn mark while a plant is being sown', () => {
      expect(hitReach(true)).toBeLessThan(1.6);
    });

    it('keeps the 24 px hit area when no plant is being sown', () => {
      expect(hitReach(false)).toBeGreaterThan(11);
    });
  });
});
