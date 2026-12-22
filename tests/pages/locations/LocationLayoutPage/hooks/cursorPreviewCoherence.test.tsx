import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { useLayoutPlantPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantPlacement';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import type { Coordinates } from '../../../../../src/types/PlantInstance/PlantInstance';
import type { BrushPatternType } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } })
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn().mockResolvedValue({
    id: 'plant-1',
    phenology: { sowing: { seedsPerHole: { min: 2 } } }
  })
}));

const BED: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const SEEDBED: ResolvedBed = {
  ...BED,
  id: 'bed-s',
  name: 'Semillero',
  width: 50,
  height: 50,
  position: { x: 200, y: 0 },
  bedType: 'seedbed'
};

const SAVED_CROPS = [
  { x: 30, y: 30 },
  { x: 50, y: 70 },
  { x: 75, y: 40 }
].map((position, index) =>
  buildCropPlacementItem({
    id: `saved-${index}`,
    bedId: BED.id,
    position,
    vitalRadius: 15
  })
);

const PLANT = buildPlantListItem({
  id: 'plant-1',
  traits: { ...buildPlantListItem().traits, spacingCm: { min: 20, max: 40 } }
});

const BED_POINTS = [10, 30, 50, 70, 90].flatMap((x) =>
  [10, 35, 60, 85].map((y) => ({ x, y }))
);

const SEEDBED_POINTS = [0.5, 10, 25, 40, 49.5].flatMap((x) =>
  [0.5, 15, 35, 49.5].map((y) => ({ x: SEEDBED.position.x + x, y }))
);

type Placement = ReturnType<typeof useLayoutPlantPlacement>;
type Outcome = 'free' | 'collision' | 'out';

function renderPlacement(activeBedId: string) {
  const cropsByBed = new Map<string, readonly CropPlacementItem[]>([
    [BED.id, SAVED_CROPS],
    [SEEDBED.id, []]
  ]);
  const queryClient = createTestQueryClient();
  return renderHook(
    () =>
      useLayoutPlantPlacement({
        beds: [BED, SEEDBED],
        cropsByBed,
        activeBedId
      }),
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <ToastProvider>{children}</ToastProvider>
        </QueryClientProvider>
      )
    }
  );
}

function cropsIn(placement: Placement, bedId: string) {
  return placement.effectiveCropsByBed.get(bedId) ?? [];
}

function newPositions(
  placement: Placement,
  bedId: string,
  knownIds: ReadonlySet<string>
): readonly Coordinates[] {
  return cropsIn(placement, bedId)
    .filter((crop) => !knownIds.has(crop.id))
    .map((crop) => crop.position);
}

function outcomeOf(placement: Placement): Outcome {
  const items = placement.cursor.preview?.items ?? [];
  if (items.some((item) => !item.hasCollision && !item.isOutOfBounds)) {
    return 'free';
  }
  return items.some((item) => item.isOutOfBounds) ? 'out' : 'collision';
}

function freeLocals(placement: Placement): readonly Coordinates[] {
  return (placement.cursor.preview?.items ?? [])
    .filter((item) => !item.hasCollision && !item.isOutOfBounds)
    .map((item) => item.local);
}

interface Sample {
  readonly hasPreview: boolean;
  readonly outcome: Outcome;
  readonly expected: readonly Coordinates[];
  readonly created: readonly Coordinates[];
}

function sowAt(
  result: { readonly current: Placement },
  bedId: string,
  point: Coordinates,
  click: (point: Coordinates) => void
): Sample {
  act(() =>
    result.current.cursor.hoverAt({ global: point, isOverCrop: false })
  );
  const hasPreview = result.current.cursor.preview !== null;
  const outcome = outcomeOf(result.current);
  const expected = freeLocals(result.current);
  const knownIds = new Set(
    cropsIn(result.current, bedId).map((crop) => crop.id)
  );
  click(point);
  const created = newPositions(result.current, bedId, knownIds);
  return { hasPreview, outcome, expected, created };
}

function tapWithSinglePlant(result: { readonly current: Placement }) {
  return (point: Coordinates): void => {
    act(() => result.current.tapPlace(point));
  };
}

function strokeWithBrush(result: { readonly current: Placement }) {
  return (point: Coordinates): void => {
    act(() => result.current.brush.handlePointerDown(point));
    act(() => result.current.brush.handlePointerUp());
  };
}

function choosePlant(
  result: { readonly current: Placement },
  toolMode: 'plant-single' | 'brush',
  pattern: BrushPatternType = 'individual'
): void {
  act(() => result.current.selectPalettePlant(PLANT));
  act(() => result.current.setToolMode(toolMode));
  act(() => result.current.setBrushPattern(pattern));
}

function outcomesOf(samples: readonly Sample[]): ReadonlySet<Outcome> {
  return new Set(samples.map((sample) => sample.outcome));
}

describe('cursor preview coherence with the click in a regular bed', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches the single plant click in every point', () => {
    const { result } = renderPlacement(BED.id);
    choosePlant(result, 'plant-single');

    const samples = BED_POINTS.map((point) =>
      sowAt(result, BED.id, point, tapWithSinglePlant(result))
    );

    expect(samples.every((sample) => sample.hasPreview)).toBe(true);
    expect(outcomesOf(samples)).toEqual(new Set(['free', 'collision']));
    expect(samples.map((sample) => sample.created)).toEqual(
      samples.map((sample) => sample.expected)
    );
  });

  it.each([
    'individual',
    'single-row',
    'double-row',
    'staggered-triangle'
  ] as const)('matches the %s brush click in every point', (pattern) => {
    const { result } = renderPlacement(BED.id);
    choosePlant(result, 'brush', pattern);

    const samples = BED_POINTS.map((point) =>
      sowAt(result, BED.id, point, strokeWithBrush(result))
    );

    expect(samples.every((sample) => sample.hasPreview)).toBe(true);
    expect(outcomesOf(samples).has('free')).toBe(true);
    expect(outcomesOf(samples).has('collision')).toBe(true);
    expect(samples.map((sample) => sample.created)).toEqual(
      samples.map((sample) => sample.expected)
    );
  });
});

describe('cursor preview coherence with the click in a seedbed', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['a single plant', 'plant-single', tapWithSinglePlant],
    ['the brush', 'brush', strokeWithBrush]
  ] as const)('matches the hole sown with %s', async (_label, tool, click) => {
    const { result } = renderPlacement(SEEDBED.id);
    choosePlant(result, tool);
    await waitFor(() => expect(result.current.holeSowing.seedCount).toBe(2));

    const samples = SEEDBED_POINTS.map((point) =>
      sowAt(result, SEEDBED.id, point, click(result))
    );

    expect(samples.every((sample) => sample.hasPreview)).toBe(true);
    expect(outcomesOf(samples).has('free')).toBe(true);
    expect(outcomesOf(samples).has('out')).toBe(true);
    expect(samples.map((sample) => sample.created.length)).toEqual(
      samples.map((sample) => (sample.outcome === 'free' ? 2 : 0))
    );
  });
});
