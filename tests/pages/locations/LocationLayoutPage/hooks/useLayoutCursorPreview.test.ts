import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SEEDBED_TYPE } from '../../../../../src/types/Bed/Bed';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { calculateVitalRadius } from '../../../../../src/components/beds/visualizer/utils/spatialCollisions';
import { planCursorPreview } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cursorPreviewPlan';
import {
  useLayoutCursorPreview,
  type CursorPreviewContext,
  type CursorPreviewSources
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutCursorPreview';
import { generateHexagonalHoleCandidates } from '../../../../../src/shared/utils/sowingHole/holeLayout';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS,
  type PointerHover
} from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

function plantWithSpacing(id: string, min: number) {
  const base = buildPlantListItem();
  return buildPlantListItem({
    id,
    traits: { ...base.traits, spacingCm: { min, max: min * 2 } }
  });
}

const PLANT = plantWithSpacing('plant-1', 40);

const HOVER: PointerHover = { global: { x: 50, y: 50 }, isOverCrop: false };

const CONTEXT: CursorPreviewContext = {
  toolMode: PLANTING_TOOLS.brush,
  beds: [BED],
  activeBedId: BED.id,
  cropsByBed: new Map()
};

const SOURCES: CursorPreviewSources = {
  brush: { brushPattern: BRUSH_PATTERNS.individual, isDrawing: false },
  palette: { activePlant: PLANT, preview: null },
  holeSowing: { seedCount: 1 },
  marquee: { groupMovePreview: null }
};

interface HookProps {
  readonly context: CursorPreviewContext;
  readonly sources: CursorPreviewSources;
}

function setup(sources: CursorPreviewSources = SOURCES) {
  const initialProps: HookProps = { context: CONTEXT, sources };
  const utils = renderHook(
    (props: HookProps) => useLayoutCursorPreview(props.context, props.sources),
    { initialProps }
  );
  return { ...utils, initialProps };
}

function appendModal(): HTMLElement {
  const dialog = document.createElement('div');
  dialog.setAttribute('aria-modal', 'true');
  const button = document.createElement('button');
  dialog.append(button);
  document.body.append(dialog);
  return button;
}

describe('useLayoutCursorPreview', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('plans the preview of the last hover', () => {
    const { result } = setup();

    act(() => result.current.hoverAt(HOVER));

    expect(result.current.preview).not.toBeNull();
    expect(result.current.preview).toEqual(
      planCursorPreview({
        ...CONTEXT,
        hover: HOVER,
        brushPattern: BRUSH_PATTERNS.individual,
        activePlant: PLANT,
        seedCount: 1,
        isSuspended: false
      })
    );
  });

  it.each([
    [
      'a null hover',
      (hook: ReturnType<typeof useLayoutCursorPreview>) => hook.hoverAt(null)
    ],
    ['clear', (hook: ReturnType<typeof useLayoutCursorPreview>) => hook.clear()]
  ])('hides the preview after %s', (_label, hide) => {
    const { result } = setup();
    act(() => result.current.hoverAt(HOVER));
    expect(result.current.preview).not.toBeNull();

    act(() => hide(result.current));

    expect(result.current.preview).toBeNull();
  });

  it('hides the preview when the select tool becomes active', () => {
    const { result, rerender, initialProps } = setup();
    act(() => result.current.hoverAt(HOVER));
    expect(result.current.preview).not.toBeNull();

    rerender({
      ...initialProps,
      context: { ...CONTEXT, toolMode: PLANTING_TOOLS.select }
    });

    expect(result.current.preview).toBeNull();
  });

  it('follows a plant change without a new hover', () => {
    const { result, rerender, initialProps } = setup();
    act(() => result.current.hoverAt(HOVER));

    rerender({
      ...initialProps,
      sources: {
        ...SOURCES,
        palette: { activePlant: plantWithSpacing('plant-2', 60), preview: null }
      }
    });

    expect(result.current.preview?.items[0]?.vitalRadius).toBe(
      calculateVitalRadius(60)
    );
  });

  it('follows a draft change without a new hover', () => {
    const { result, rerender, initialProps } = setup();
    act(() => result.current.hoverAt(HOVER));
    expect(result.current.preview?.items[0]?.hasCollision).toBe(false);

    rerender({
      ...initialProps,
      context: {
        ...CONTEXT,
        cropsByBed: new Map([
          [
            BED.id,
            [
              buildCropPlacementItem({
                bedId: BED.id,
                position: { x: 50, y: 50 }
              })
            ]
          ]
        ])
      }
    });

    expect(result.current.preview?.items[0]?.hasCollision).toBe(true);
  });

  it('follows the seeds per hole without a new hover', () => {
    const seedbed: ResolvedBed = {
      ...BED,
      id: 'seedbed',
      width: 50,
      height: 50,
      bedType: SEEDBED_TYPE
    };
    const crops = generateHexagonalHoleCandidates({ x: 25, y: 25 })
      .slice(1)
      .map((position, index) =>
        buildCropPlacementItem({
          id: `seed-${index}`,
          bedId: seedbed.id,
          position
        })
      );
    const context: CursorPreviewContext = {
      ...CONTEXT,
      beds: [seedbed],
      activeBedId: seedbed.id,
      cropsByBed: new Map([[seedbed.id, crops]])
    };
    const { result, rerender } = renderHook(
      (props: HookProps) =>
        useLayoutCursorPreview(props.context, props.sources),
      { initialProps: { context, sources: SOURCES } }
    );
    act(() =>
      result.current.hoverAt({ global: { x: 25, y: 25 }, isOverCrop: false })
    );
    expect(result.current.preview?.items[0]?.hasCollision).toBe(false);

    rerender({
      context,
      sources: { ...SOURCES, holeSowing: { seedCount: 2 } }
    });

    expect(result.current.preview?.items[0]?.hasCollision).toBe(true);
  });

  it.each([
    [
      'a brush stroke',
      { brush: { brushPattern: BRUSH_PATTERNS.individual, isDrawing: true } }
    ],
    [
      'a drag preview',
      {
        palette: {
          activePlant: PLANT,
          preview: {
            bedId: BED.id,
            local: { x: 10, y: 10 },
            vitalRadius: 20,
            commonName: 'Tomate',
            hasCollision: false,
            isOutOfBounds: false
          }
        }
      }
    ],
    [
      'a group move',
      { marquee: { groupMovePreview: { bedId: BED.id, items: [] } } }
    ]
  ] as const)('hides the preview during %s', (_label, overrides) => {
    const { result } = setup({ ...SOURCES, ...overrides });

    act(() => result.current.hoverAt(HOVER));

    expect(result.current.preview).toBeNull();
  });

  it('ignores the hover while a modal dialog is open', () => {
    appendModal();
    const { result } = setup();

    act(() => result.current.hoverAt(HOVER));

    expect(result.current.preview).toBeNull();
  });

  it('hides the preview when the focus enters a modal dialog', () => {
    const { result } = setup();
    act(() => result.current.hoverAt(HOVER));
    expect(result.current.preview).not.toBeNull();

    const button = appendModal();
    act(() => button.focus());

    expect(result.current.preview).toBeNull();
  });
});
