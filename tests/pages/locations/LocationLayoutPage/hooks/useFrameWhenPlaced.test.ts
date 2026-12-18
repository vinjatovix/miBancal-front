import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ResolvedGreenhouse } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { useFrameWhenPlaced } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useFrameWhenPlaced';

const VISIBLE = '0 0 1000 800';

function greenhouse(x: number, y: number): ResolvedGreenhouse {
  return {
    id: 'gh',
    name: 'Norte',
    width: 400,
    height: 200,
    position: { x, y },
    rotation: 0
  };
}

function setup() {
  const onFitToView = vi.fn();
  const rendered = renderHook(
    ({ placed }: { placed: readonly ResolvedGreenhouse[] }) =>
      useFrameWhenPlaced(placed, VISIBLE, onFitToView),
    { initialProps: { placed: [] as readonly ResolvedGreenhouse[] } }
  );
  return { ...rendered, onFitToView };
}

describe('useFrameWhenPlaced', () => {
  it('frames a greenhouse that appears outside the visible area once', () => {
    const { result, rerender, onFitToView } = setup();

    act(() => result.current('gh'));
    rerender({ placed: [greenhouse(245, -292)] });
    rerender({ placed: [greenhouse(245, -292)] });

    expect(onFitToView).toHaveBeenCalledTimes(1);
    expect(onFitToView).toHaveBeenCalledWith(['gh']);
  });

  it('does not frame a greenhouse that appears inside the visible area', () => {
    const { result, rerender, onFitToView } = setup();

    act(() => result.current('gh'));
    rerender({ placed: [greenhouse(300, 300)] });

    expect(onFitToView).not.toHaveBeenCalled();
  });
});
