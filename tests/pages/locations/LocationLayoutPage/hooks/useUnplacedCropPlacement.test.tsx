import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { useUnplacedCropPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useUnplacedCropPlacement';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED: ResolvedBed = {
  id: 'bed-1',
  name: 'Bancal 1',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  bedType: 'raised_bed',
  position: { x: 0, y: 0 },
  rotation: 0
};

const placed = buildCropPlacementItem({
  id: 'p1',
  bedId: BED.id,
  position: { x: 20, y: 20 },
  vitalRadius: 5
});
const unplaced = omitKeys(
  buildCropPlacementItem({ id: 'u1', bedId: BED.id, vitalRadius: 5 }),
  ['position']
);

function setup() {
  const placeUnplaced = vi.fn();
  const onAnnounceError = vi.fn();
  const view = renderHook(() =>
    useUnplacedCropPlacement({
      beds: [BED],
      effectiveCropsByBed: new Map([[BED.id, [placed]]]),
      effectiveUnplacedByBed: new Map([[BED.id, [unplaced]]]),
      placeUnplaced,
      onAnnounceError
    })
  );
  return { ...view, placeUnplaced, onAnnounceError };
}

describe('useUnplacedCropPlacement', () => {
  it('keeps the active crop on start', () => {
    const { result } = setup();

    act(() => result.current.start('u1'));

    expect(result.current.activeCropId).toBe('u1');
    expect(result.current.isPlacing).toBe(true);
  });

  it('shows the preview of the crop in its bed on start', () => {
    const { result } = setup();

    act(() => result.current.start('u1'));

    expect(result.current.preview).toEqual(
      expect.objectContaining({ bedId: BED.id, vitalRadius: 5 })
    );
  });

  it('places the crop on a free point and ends the placement', () => {
    const { result, placeUnplaced } = setup();
    act(() => result.current.start('u1'));

    act(() => result.current.tap({ x: 70, y: 70 }));

    expect(placeUnplaced).toHaveBeenCalledWith([
      { cropId: 'u1', position: { x: 70, y: 70 } }
    ]);
    expect(result.current.isPlacing).toBe(false);
  });

  it('does not place the crop on a collision and says why', () => {
    const { result, placeUnplaced, onAnnounceError } = setup();
    act(() => result.current.start('u1'));

    act(() => result.current.tap({ x: 21, y: 21 }));

    expect(placeUnplaced).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(
      'Colisión detectada con otro cultivo. No se puede soltar aquí.'
    );
    expect(result.current.isPlacing).toBe(true);
  });

  it('does not place the crop on a point outside the bed', () => {
    const { result, placeUnplaced } = setup();
    act(() => result.current.start('u1'));

    act(() => result.current.tap({ x: 300, y: 300 }));

    expect(placeUnplaced).not.toHaveBeenCalled();
    expect(result.current.isPlacing).toBe(true);
  });

  it('clears the active crop and the preview on cancel', () => {
    const { result } = setup();
    act(() => result.current.start('u1'));

    act(() => result.current.cancel());

    expect(result.current.activeCropId).toBeNull();
    expect(result.current.preview).toBeNull();
  });
});

describe('useUnplacedCropPlacement release', () => {
  it('places the crop at the last point inside its bed', () => {
    const { result, placeUnplaced } = setup();
    act(() => result.current.start('u1'));
    act(() => result.current.hover({ x: 60, y: 60 }));

    act(() => result.current.release());

    expect(placeUnplaced).toHaveBeenCalledWith([
      { cropId: 'u1', position: { x: 60, y: 60 } }
    ]);
  });

  it('does not place the crop when the pointer left its bed', () => {
    const { result, placeUnplaced } = setup();
    act(() => result.current.start('u1'));
    act(() => result.current.hover({ x: 300, y: 300 }));

    act(() => result.current.release());

    expect(placeUnplaced).not.toHaveBeenCalled();
  });
});
