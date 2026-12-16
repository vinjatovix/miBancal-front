import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { DraftPlacement } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  serverPlacementLookup,
  useLayoutDraft
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutDraft';
import { buildGreenhouseSummary } from '../../../../fixtures/locations/buildGreenhouse';
import { buildLocationLayout } from '../../../../fixtures/locations/buildLocationLayout';

const SERVER: Record<string, DraftPlacement> = {
  a: { position: { x: 10, y: 10 }, rotation: 30 },
  b: { position: null, rotation: 0 }
};

function getServerPlacement(id: string): DraftPlacement {
  return SERVER[id] ?? { position: null, rotation: 0 };
}

function renderDraft() {
  return renderHook(() => useLayoutDraft(getServerPlacement));
}

describe('useLayoutDraft', () => {
  it('starts clean', () => {
    const { result } = renderDraft();

    expect(result.current.dirty).toBe(false);
    expect(result.current.placements.size).toBe(0);
  });

  it('moving a bed updates its position and marks dirty keeping rotation', () => {
    const { result } = renderDraft();

    act(() => {
      result.current.moveBed('a', { x: 55, y: 60 });
    });

    expect(result.current.dirty).toBe(true);
    expect(result.current.placements.get('a')).toEqual({
      position: { x: 55, y: 60 },
      rotation: 30
    });
  });

  it('rotating a bed normalizes the angle to 0-359', () => {
    const { result } = renderDraft();

    act(() => {
      result.current.rotateBed('a', 365);
    });

    expect(result.current.placements.get('a')?.rotation).toBe(5);
  });

  it('unplacing a bed sets its position to null', () => {
    const { result } = renderDraft();

    act(() => {
      result.current.unplaceBed('a');
    });

    expect(result.current.placements.get('a')).toEqual({
      position: null,
      rotation: 30
    });
  });

  it('discarding empties the draft', () => {
    const { result } = renderDraft();

    act(() => {
      result.current.moveBed('a', { x: 1, y: 1 });
    });
    act(() => {
      result.current.discard();
    });

    expect(result.current.dirty).toBe(false);
    expect(result.current.placements.size).toBe(0);
  });

  it('marking saved empties the draft', () => {
    const { result } = renderDraft();

    act(() => {
      result.current.moveBed('a', { x: 1, y: 1 });
    });
    act(() => {
      result.current.markSaved();
    });

    expect(result.current.dirty).toBe(false);
    expect(result.current.placements.size).toBe(0);
  });
});

describe('serverPlacementLookup', () => {
  const GREENHOUSE_ID = '66666666-6666-4666-8666-666666666661';
  const layout = buildLocationLayout({
    greenhouses: [
      buildGreenhouseSummary({
        id: GREENHOUSE_ID,
        position: { x: 40, y: 60 },
        rotation: 30
      })
    ]
  });

  it('returns the position and rotation of a greenhouse', () => {
    expect(serverPlacementLookup(layout)(GREENHOUSE_ID)).toEqual({
      position: { x: 40, y: 60 },
      rotation: 30
    });
  });

  it('returns a greenhouse to its server placement on discard', () => {
    const lookup = serverPlacementLookup(layout);
    const { result } = renderHook(() => useLayoutDraft(lookup));

    act(() => {
      result.current.moveBed(GREENHOUSE_ID, { x: 500, y: 500 });
    });
    expect(result.current.placements.get(GREENHOUSE_ID)?.position).toEqual({
      x: 500,
      y: 500
    });
    act(() => {
      result.current.discard();
    });

    expect(result.current.placements.has(GREENHOUSE_ID)).toBe(false);
    expect(lookup(GREENHOUSE_ID).position).toEqual({ x: 40, y: 60 });
  });
});
