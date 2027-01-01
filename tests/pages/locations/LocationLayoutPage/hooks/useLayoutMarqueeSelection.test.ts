import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../../src/i18n/messages/seeds';
import { useLayoutMarqueeSelection } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutMarqueeSelection';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { getSeedLot } from '../../../../../src/services/seedLots.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { toastActions } from '../../../../../src/shared/toast/useToast';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/seedLots.service', () => ({
  getSeedLot: vi.fn().mockResolvedValue({})
}));

function buildBed(overrides: Partial<ResolvedBed> = {}): ResolvedBed {
  return {
    id: 'bed-a',
    name: 'Bancal A',
    width: 100,
    height: 100,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0,
    ...overrides
  };
}

const bedA = buildBed();
const bedB = buildBed({ id: 'bed-b', position: { x: 200, y: 0 } });
const seedbedA = buildBed({ bedType: 'seedbed' });

function bedsByIdOf(
  beds: readonly ResolvedBed[]
): ReadonlyMap<string, ResolvedBed> {
  return new Map(beds.map((bed) => [bed.id, bed]));
}

const cropA1 = buildCropPlacementItem({
  id: 'crop-a1',
  bedId: 'bed-a',
  position: { x: 30, y: 30 },
  vitalRadius: 10
});
const cropA2 = buildCropPlacementItem({
  id: 'crop-a2',
  bedId: 'bed-a',
  position: { x: 60, y: 60 },
  vitalRadius: 10
});

function buildCropsByBed(
  crops: readonly CropPlacementItem[] = [cropA1, cropA2]
): ReadonlyMap<string, readonly CropPlacementItem[]> {
  return new Map([['bed-a', crops]]);
}

function setup(
  overrides: Partial<Parameters<typeof useLayoutMarqueeSelection>[0]> = {}
) {
  const addCrops = vi.fn<(inputs: readonly unknown[]) => readonly string[]>(
    () => ['crop-new']
  );
  const moveCrops = vi.fn();
  const removeCrops = vi.fn();
  const onAnnounceError = vi.fn();
  const params = {
    isEnabled: true,
    beds: [bedA, bedB],
    cropsByBed: buildCropsByBed(),
    activeBedId: null,
    addCrops,
    moveCrops,
    removeCrops,
    onAnnounceError,
    ...overrides
  };
  const utils = renderHook((props) => useLayoutMarqueeSelection(props), {
    initialProps: {
      ...params,
      bedsById: params.bedsById ?? bedsByIdOf(params.beds)
    }
  });
  return { ...utils, addCrops, moveCrops, removeCrops, onAnnounceError };
}

describe('useLayoutMarqueeSelection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('starts with an empty selection', () => {
    const { result } = setup();
    expect(result.current.selectedCropIds.size).toBe(0);
    expect(result.current.selectedCropCount).toBe(0);
    expect(result.current.selectionBox).toBeNull();
    expect(result.current.selectionBedId).toBeNull();
    expect(result.current.marqueeBox).toBeNull();
    expect(result.current.groupMovePreview).toBeNull();
  });

  it('toggles crop selection on and off', () => {
    const { result } = setup();
    act(() => result.current.toggleCropSelection('crop-a1'));
    expect(result.current.selectedCropIds.has('crop-a1')).toBe(true);
    act(() => result.current.toggleCropSelection('crop-a1'));
    expect(result.current.selectedCropIds.has('crop-a1')).toBe(false);
  });

  it('toggles a crop missing from the plan on its own next to a hole', () => {
    const seedA = buildCropPlacementItem({
      id: 'seed-a',
      bedId: 'bed-a',
      holeId: 'hole-1'
    });
    const { result } = setup({
      beds: [seedbedA],
      cropsByBed: buildCropsByBed([seedA])
    });

    act(() => result.current.toggleCropSelection('unplaced-seed'));

    expect([...result.current.selectedCropIds]).toEqual(['unplaced-seed']);
  });

  it('selects an explicit set of ids and a single crop', () => {
    const { result } = setup();
    act(() => result.current.selectCropIds(new Set(['crop-a1', 'crop-a2'])));
    expect(result.current.selectedCropCount).toBe(2);
    act(() => result.current.selectSingleCrop('crop-a2'));
    expect(Array.from(result.current.selectedCropIds)).toEqual(['crop-a2']);
    act(() => result.current.selectSingleCrop(null));
    expect(result.current.selectedCropCount).toBe(0);
  });

  it('computes a bounding box for the current selection', () => {
    const { result } = setup();
    act(() => result.current.selectSingleCrop('crop-a1'));
    expect(result.current.selectionBedId).toBe('bed-a');
    expect(result.current.selectionBox).toEqual({
      minX: 16,
      minY: 16,
      maxX: 44,
      maxY: 44,
      width: 28,
      height: 28,
      center: { x: 30, y: 30 }
    });
  });

  describe('with crops of two beds', () => {
    const near = buildCropPlacementItem({
      id: 'near',
      bedId: 'bed-a',
      position: { x: 10, y: 10 },
      vitalRadius: 5
    });
    const far = buildCropPlacementItem({
      id: 'far',
      bedId: 'bed-b',
      position: { x: 80, y: 80 },
      vitalRadius: 5
    });

    const beside = buildCropPlacementItem({
      id: 'beside',
      bedId: 'bed-a',
      position: { x: 40, y: 10 },
      vitalRadius: 5
    });
    const TWO_BEDS = new Map([
      ['bed-a', [near, beside]],
      ['bed-b', [far]]
    ]);

    function setupTwoBeds(overrides: Parameters<typeof setup>[0] = {}) {
      const page = setup({ cropsByBed: TWO_BEDS, ...overrides });
      const shiftClick = (id: string) =>
        act(() =>
          page.result.current.handleCropClick(
            {
              stopPropagation: vi.fn(),
              shiftKey: true
            } as unknown as React.MouseEvent,
            id
          )
        );
      const selectedIds = () => [...page.result.current.selectedCropIds];
      return { ...page, shiftClick, selectedIds };
    }

    function setupMarqueeInOtherBed() {
      const page = setupTwoBeds({ activeBedId: 'bed-b' });
      act(() => page.result.current.selectSingleCrop('near'));
      const drawTo = (x: number, y: number) =>
        act(() => page.result.current.handlePointerMove({ x, y }, true));
      act(() => page.result.current.handlePointerDown({ x: 260, y: 60 }, true));
      return { ...page, drawTo };
    }

    it('moves the selection to the bed of the crop clicked with shift', () => {
      const { shiftClick, selectedIds } = setupTwoBeds();

      shiftClick('near');
      shiftClick('far');
      expect(selectedIds()).toEqual(['far']);

      shiftClick('near');
      expect(selectedIds()).toEqual(['near']);
    });

    it('moves the selection to the crops boxed with shift and keeps them when the box shrinks', () => {
      const { drawTo, selectedIds } = setupMarqueeInOtherBed();

      drawTo(290, 90);
      expect(selectedIds()).toEqual(['far']);

      drawTo(265, 65);
      expect(selectedIds()).toEqual(['far']);
    });

    it('keeps the selection when the box drawn with shift touches no crop', () => {
      const { result, drawTo, selectedIds } = setupMarqueeInOtherBed();

      drawTo(270, 70);
      act(() => result.current.handlePointerUp());

      expect(selectedIds()).toEqual(['near']);
    });

    it('moves the selection to the whole hole of a seedbed', () => {
      const seeds = ['seed-1', 'seed-2'].map((id) =>
        buildCropPlacementItem({ id, bedId: 'bed-b', holeId: 'hole-1' })
      );
      const { shiftClick, selectedIds } = setupTwoBeds({
        beds: [bedA, { ...bedB, bedType: 'seedbed' }],
        cropsByBed: new Map([
          ['bed-a', [near]],
          ['bed-b', seeds]
        ])
      });

      shiftClick('near');
      shiftClick('seed-1');

      expect(selectedIds()).toEqual(['seed-1', 'seed-2']);
    });

    it('selects every new crop after duplicating', () => {
      const { result, shiftClick, selectedIds } = setupTwoBeds({
        addCrops: () => ['new-1', 'new-2']
      });
      shiftClick('near');
      shiftClick('beside');

      act(() => result.current.duplicateSelectedCrops());

      expect(selectedIds()).toEqual(['new-1', 'new-2']);
    });

    it('duplicates inside the bed of the selection', () => {
      const distant = buildCropPlacementItem({
        id: 'distant',
        bedId: 'bed-b',
        position: { x: 200, y: 50 },
        vitalRadius: 5
      });
      const { result, addCrops, shiftClick } = setupTwoBeds({
        beds: [bedA, { ...bedB, width: 300 }],
        cropsByBed: new Map([
          ['bed-a', [near]],
          ['bed-b', [distant]]
        ])
      });
      shiftClick('near');
      shiftClick('distant');

      act(() => result.current.duplicateSelectedCrops());

      expect(addCrops).toHaveBeenCalledExactlyOnceWith([
        expect.objectContaining({
          bedId: 'bed-b',
          position: { x: 211, y: 61 }
        })
      ]);
    });

    it('drags nothing when pressing outside the box of the bed', () => {
      const { result, moveCrops, shiftClick } = setupTwoBeds();
      shiftClick('near');
      shiftClick('far');

      act(() => result.current.handlePointerDown({ x: 80, y: 80 }));
      act(() => result.current.handlePointerMove({ x: 75, y: 75 }));

      expect(result.current.groupMovePreview).toBeNull();
      act(() => result.current.handlePointerUp());
      expect(moveCrops).not.toHaveBeenCalled();
    });

    it('boxes and drags the crop of the new bed', () => {
      const { result, moveCrops, shiftClick } = setupTwoBeds();
      shiftClick('near');
      shiftClick('far');
      expect(result.current.selectionBedId).toBe('bed-b');
      expect(result.current.selectionBox).toMatchObject({
        minX: 71,
        minY: 71,
        maxX: 89,
        maxY: 89
      });

      act(() => result.current.handlePointerDown({ x: 285, y: 85 }));
      act(() => result.current.handlePointerMove({ x: 275, y: 75 }));
      expect(result.current.groupMovePreview).toMatchObject({
        bedId: 'bed-b',
        items: [{ id: 'far' }]
      });
      act(() => result.current.handlePointerUp());

      expect(moveCrops.mock.calls[0][0]).toEqual([
        expect.objectContaining({ id: 'far', position: { x: 70, y: 70 } })
      ]);
    });
  });

  it('handleCropClick single-selects and shift-toggles, honoring isEnabled', () => {
    const { result, rerender } = setup();
    const stopPropagation = vi.fn();
    act(() =>
      result.current.handleCropClick(
        { stopPropagation, shiftKey: false } as unknown as React.MouseEvent,
        'crop-a1'
      )
    );
    expect(Array.from(result.current.selectedCropIds)).toEqual(['crop-a1']);
    act(() =>
      result.current.handleCropClick(
        { stopPropagation, shiftKey: true } as unknown as React.MouseEvent,
        'crop-a2'
      )
    );
    expect(result.current.selectedCropCount).toBe(2);

    rerender({
      isEnabled: false,
      beds: [bedA, bedB],
      bedsById: bedsByIdOf([bedA, bedB]),
      cropsByBed: buildCropsByBed(),
      activeBedId: null,
      addCrops: vi.fn(() => []),
      moveCrops: vi.fn(),
      removeCrops: vi.fn(),
      onAnnounceError: vi.fn()
    });
    const before = result.current.selectedCropCount;
    act(() =>
      result.current.handleCropClick(
        { stopPropagation, shiftKey: false } as unknown as React.MouseEvent,
        'crop-a1'
      )
    );
    expect(result.current.selectedCropCount).toBe(before);
  });

  it('ignores pointer interactions while disabled', () => {
    const { result } = setup({ isEnabled: false });
    act(() => result.current.handlePointerDown({ x: 30, y: 30 }));
    expect(result.current.isMarqueeActive).toBe(false);
  });

  it('runs a marquee selection over crops inside the drawn box', () => {
    const { result } = setup();
    act(() => result.current.handlePointerDown({ x: 10, y: 10 }));
    expect(result.current.isMarqueeActive).toBe(true);
    expect(result.current.marqueeBedId).toBe('bed-a');
    act(() => result.current.handlePointerMove({ x: 70, y: 70 }));
    expect(result.current.marqueeBox).not.toBeNull();
    expect(result.current.selectedCropIds.has('crop-a1')).toBe(true);
    expect(result.current.selectedCropIds.has('crop-a2')).toBe(true);
    act(() => result.current.handlePointerUp());
    expect(result.current.isMarqueeActive).toBe(false);
  });

  it('extends a marquee selection additively with shift', () => {
    const { result } = setup();
    act(() => result.current.selectSingleCrop('crop-a2'));
    act(() => result.current.handlePointerDown({ x: 10, y: 10 }, true));
    act(() => result.current.handlePointerMove({ x: 40, y: 40 }, true));
    expect(result.current.selectedCropIds.has('crop-a1')).toBe(true);
    expect(result.current.selectedCropIds.has('crop-a2')).toBe(true);
  });

  it('clears selection when pointer down hits empty space without shift', () => {
    const { result } = setup();
    act(() => result.current.selectSingleCrop('crop-a1'));
    act(() => result.current.handlePointerDown({ x: 1000, y: 1000 }));
    expect(result.current.selectedCropCount).toBe(0);
  });

  it('moves a selected group when dragged to a valid position', () => {
    const { result, moveCrops } = setup();
    act(() => result.current.selectSingleCrop('crop-a1'));
    act(() => result.current.handlePointerDown({ x: 30, y: 30 }));
    act(() => result.current.handlePointerMove({ x: 35, y: 35 }));
    expect(result.current.groupMovePreview).not.toBeNull();
    act(() => result.current.handlePointerUp());
    expect(moveCrops).toHaveBeenCalledTimes(1);
  });

  it('announces an error when a group drag ends out of bounds', () => {
    const { result, moveCrops, onAnnounceError } = setup();
    act(() => result.current.selectSingleCrop('crop-a2'));
    act(() => result.current.handlePointerDown({ x: 60, y: 60 }));
    act(() => result.current.handlePointerMove({ x: 500, y: 500 }));
    act(() => result.current.handlePointerUp());
    expect(moveCrops).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledTimes(1);
  });

  it('deletes the selected crops and clears the selection', () => {
    const { result, removeCrops } = setup();
    act(() => result.current.deleteSelectedCrops());
    expect(removeCrops).not.toHaveBeenCalled();
    act(() => result.current.selectCropIds(new Set(['crop-a1', 'crop-a2'])));
    act(() => result.current.deleteSelectedCrops());
    expect(removeCrops).toHaveBeenCalledWith(['crop-a1', 'crop-a2']);
    expect(result.current.selectedCropCount).toBe(0);
  });

  it('duplicates the selected crops into the same bed', () => {
    const { result, addCrops } = setup();
    act(() => result.current.duplicateSelectedCrops());
    expect(addCrops).not.toHaveBeenCalled();
    act(() => result.current.selectSingleCrop('crop-a1'));
    act(() => result.current.duplicateSelectedCrops());
    expect(addCrops).toHaveBeenCalledTimes(1);
    expect(result.current.selectedCropIds.has('crop-new')).toBe(true);
  });

  it('clears all transient marquee state', () => {
    const { result } = setup();
    act(() => result.current.handlePointerDown({ x: 10, y: 10 }));
    act(() => result.current.clearSelection());
    expect(result.current.isMarqueeActive).toBe(false);
    expect(result.current.marqueeBox).toBeNull();
    expect(result.current.selectedCropCount).toBe(0);
  });

  it('selectSingleCrop expands to the entire hole', () => {
    const cropH1 = buildCropPlacementItem({
      id: 'h1',
      bedId: 'bed-a',
      holeId: 'hole-x',
      position: { x: 20, y: 20 }
    });
    const cropH2 = buildCropPlacementItem({
      id: 'h2',
      bedId: 'bed-a',
      holeId: 'hole-x',
      position: { x: 21, y: 20 }
    });
    const { result } = setup({
      beds: [seedbedA],
      cropsByBed: new Map([['bed-a', [cropH1, cropH2]]])
    });

    act(() => result.current.selectSingleCrop('h1'));

    expect(result.current.selectedCropIds).toEqual(new Set(['h1', 'h2']));
  });

  it('handleCropClick expands to the entire hole on click and shift+click', () => {
    const cropH1 = buildCropPlacementItem({
      id: 'h1',
      bedId: 'bed-a',
      holeId: 'hole-x',
      position: { x: 20, y: 20 }
    });
    const cropH2 = buildCropPlacementItem({
      id: 'h2',
      bedId: 'bed-a',
      holeId: 'hole-x',
      position: { x: 21, y: 20 }
    });
    const { result } = setup({
      beds: [seedbedA],
      cropsByBed: new Map([['bed-a', [cropH1, cropH2]]])
    });

    const stopPropagation = vi.fn();
    act(() =>
      result.current.handleCropClick(
        { stopPropagation, shiftKey: false } as unknown as React.MouseEvent,
        'h1'
      )
    );
    expect(result.current.selectedCropIds).toEqual(new Set(['h1', 'h2']));

    act(() =>
      result.current.handleCropClick(
        { stopPropagation, shiftKey: true } as unknown as React.MouseEvent,
        'h1'
      )
    );
    expect(result.current.selectedCropIds).toEqual(new Set([]));
  });

  it('marquee box selection expands to the entire hole', () => {
    const cropH1 = buildCropPlacementItem({
      id: 'h1',
      bedId: 'bed-a',
      holeId: 'hole-x',
      position: { x: 20, y: 20 }
    });
    const cropH2 = buildCropPlacementItem({
      id: 'h2',
      bedId: 'bed-a',
      holeId: 'hole-x',
      position: { x: 21, y: 20 }
    });
    const { result } = setup({
      beds: [seedbedA],
      cropsByBed: new Map([['bed-a', [cropH1, cropH2]]])
    });

    act(() => result.current.handlePointerDown({ x: 10, y: 10 }));
    act(() => result.current.handlePointerMove({ x: 20.5, y: 25 }));

    expect(result.current.selectedCropIds).toEqual(new Set(['h1', 'h2']));
  });

  it('duplicates crops without seedLotId when their seed lot is deleted (404)', async () => {
    const deletedCrop = buildCropPlacementItem({
      id: 'h1',
      bedId: 'bed-a',
      holeId: 'hole-x',
      seedLotId: 'lot-deleted',
      position: { x: 20, y: 20 }
    });
    vi.mocked(getSeedLot).mockRejectedValueOnce(new ApiError('Not found', 404));
    const toastSpy = vi.spyOn(toastActions, 'showToast');

    const { result, addCrops } = setup({
      cropsByBed: new Map([['bed-a', [deletedCrop]]])
    });

    act(() => result.current.selectSingleCrop('h1'));

    await act(async () => {
      result.current.duplicateSelectedCrops();
    });

    expect(addCrops).toHaveBeenCalledTimes(1);
    const addedItems = addCrops.mock
      .calls[0][0] as readonly LayoutCreateInput[];
    expect(addedItems[0].seedLotId).toBeUndefined();
    expect(toastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'El lote ya no está disponible; se guardará sin lote.',
        variant: 'warning'
      })
    );
  });
});

describe('useLayoutMarqueeSelection pressing an unselected hole', () => {
  const seedbed = buildBed({ bedType: 'seedbed' });
  const seeds = ['s1', 's2'].map((id, index) =>
    buildCropPlacementItem({
      id,
      bedId: seedbed.id,
      holeId: 'hole-1',
      position: { x: 30 + index * 0.2, y: 30 }
    })
  );
  const params = () => ({
    beds: [seedbed],
    cropsByBed: buildCropsByBed(seeds)
  });

  it('drags and selects the whole hole in one gesture', () => {
    const { result, moveCrops } = setup(params());

    act(() => result.current.handlePointerDown({ x: 30, y: 30 }, false, 's1'));
    expect(result.current.selectedCropIds.size).toBe(0);
    act(() => result.current.handlePointerMove({ x: 50, y: 30 }));
    expect(result.current.groupMovePreview?.items).toHaveLength(2);
    expect(result.current.marqueeBox).toBeNull();
    act(() => result.current.handlePointerUp());

    expect(result.current.selectedCropIds).toEqual(new Set(['s1', 's2']));
    expect(moveCrops.mock.calls[0][0]).toEqual([
      { id: 's1', position: { x: 50, y: 30 } },
      { id: 's2', position: { x: 50.2, y: 30 } }
    ]);
  });

  it('neither moves nor selects on a press without movement', () => {
    const { result, moveCrops } = setup(params());

    act(() => result.current.handlePointerDown({ x: 30, y: 30 }, false, 's1'));
    act(() => result.current.handlePointerUp());

    expect(moveCrops).not.toHaveBeenCalled();
    expect(result.current.selectedCropIds.size).toBe(0);
  });
});
