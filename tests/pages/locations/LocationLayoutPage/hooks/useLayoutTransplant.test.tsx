import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { Point } from '../../../../../src/components/beds/layout/utils/layoutGeometry';
import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { destinationsOf } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import { useLayoutPlantPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantPlacement';
import { PENDING_CHOICES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPending';
import { TRANSPLANT_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import { useLayoutTransplant } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutTransplant';
import { useTransplantView } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useTransplantView';
import { getBedList } from '../../../../../src/services/beds.service';
import { transplantPlantInstances } from '../../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import type { Bed } from '../../../../../src/types/Bed/Bed';
import { BRUSH_PATTERNS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildBed } from '../../../../fixtures/beds/buildBed';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildSpatialConflictError } from '../../../../fixtures/plantInstances/buildSpatialConflictError';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { createProvidersWrapper } from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  transplantPlantInstances: vi.fn(),
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedGetBedList = vi.mocked(getBedList);
const mockedTransplant = vi.mocked(transplantPlantInstances);

const TODAY = '2026-12-21';

function resolvedBed(id: string, x: number): ResolvedBed {
  return {
    id,
    name: id === 'source' ? 'Semillero' : 'Bancal grande',
    width: 100,
    height: 100,
    shape: { kind: 'rectangle' },
    bedType: id === 'source' ? 'seedbed' : 'raised_bed',
    position: { x, y: 0 },
    rotation: 0
  };
}

const SOURCE = resolvedBed('source', 0);
const TARGET = resolvedBed('target', 200);
const OTHER = resolvedBed('other', 400);
const BEDS = [SOURCE, TARGET, OTHER];

function apiBed(bed: ResolvedBed): Bed {
  return buildBed({
    id: bed.id,
    name: bed.name,
    bedType: bed.bedType,
    locationId: 'loc-1',
    location: { id: 'loc-1', name: 'Huerto' },
    position: bed.position
  });
}

const lettuce = buildCropPlacementItem({
  id: 'lettuce',
  bedId: SOURCE.id,
  position: { x: 20, y: 20 },
  vitalRadius: 5,
  growthStatus: 'growing',
  enteredAt: '2026-12-01'
});
const onion = buildCropPlacementItem({
  id: 'onion',
  bedId: SOURCE.id,
  position: { x: 60, y: 60 },
  vitalRadius: 5,
  growthStatus: 'growing',
  enteredAt: '2026-12-10'
});

const seedlings = [1, 2, 3, 4, 5, 6].map((n) =>
  buildCropPlacementItem({
    id: `seedling-${n}`,
    bedId: SOURCE.id,
    position: { x: 10 * n, y: 90 },
    vitalRadius: 5,
    growthStatus: 'growing',
    enteredAt: '2026-12-01'
  })
);
const SEEDLING_IDS = seedlings.map((crop) => crop.id);

function cropsByBed(): ReadonlyMap<string, readonly CropPlacementItem[]> {
  return new Map([
    [SOURCE.id, [lettuce, onion, ...seedlings]],
    [TARGET.id, []],
    [OTHER.id, []]
  ]);
}

const PREVIOUS_VIEW = { zoom: 1, panX: 15, panY: 30 };
const animateTo = vi.fn();
const fitToView = vi.fn();

function useHarness() {
  const placement = useLayoutPlantPlacement({
    locationId: 'loc-1',
    beds: BEDS,
    cropsByBed: CROPS,
    activeBedId: null
  });
  const view = useTransplantView({
    viewport: { ...PREVIOUS_VIEW, animateTo },
    onFitToView: fitToView
  });
  const transplant = useLayoutTransplant({
    placement,
    beds: BEDS,
    locationId: 'loc-1',
    view
  });
  return { placement, transplant };
}

const CROPS = cropsByBed();

type Harness = ReturnType<
  typeof renderHook<ReturnType<typeof useHarness>, unknown>
>['result'];

function setupWithClient() {
  const client = createTestQueryClient();
  const view = renderHook(() => useHarness(), {
    wrapper: createProvidersWrapper(client)
  });
  return { result: view.result, client };
}

function setup() {
  return setupWithClient().result;
}

async function openWithBoth(
  result: Harness,
  cropIds: readonly string[] = ['lettuce', 'onion']
): Promise<void> {
  act(() => result.current.placement.selectCropIds(new Set(cropIds)));
  act(() => result.current.transplant.open());
  await waitFor(() =>
    expect(result.current.transplant.destinations.groups).not.toHaveLength(0)
  );
}

async function openPlacingInTarget(
  result: Harness,
  cropIds?: readonly string[]
): Promise<void> {
  await openWithBoth(result, cropIds);
  act(() => result.current.transplant.chooseDestination(TARGET.id));
  act(() => result.current.transplant.startPlacing());
}

function inTarget({ x, y }: Point): Point {
  return { x: TARGET.position.x + x, y };
}

function strokeTarget(result: Harness, from: Point, to: Point): void {
  const gesture = () => result.current.transplant.placingGesture;
  act(() => gesture().pointerDown(inTarget(from)));
  act(() => gesture().pointerMove(inTarget(to)));
  act(() => gesture().pointerUp());
}

function tapTarget(result: Harness, local: Point): void {
  strokeTarget(result, local, local);
}

function hoverTarget(result: Harness, local: Point): void {
  act(() =>
    result.current.transplant.placingGesture.hover({ global: inTarget(local) })
  );
}

function placeBoth(result: Harness): void {
  strokeTarget(result, { x: 20, y: 50 }, { x: 80, y: 50 });
}

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  mockedGetBedList.mockResolvedValue(BEDS.map(apiBed));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useLayoutTransplant phases', () => {
  it('does not open while the plan is saved', () => {
    const result = setup();
    act(() => result.current.placement.selectCropIds(new Set(['lettuce'])));
    act(() =>
      result.current.placement.interaction.dispatch({
        type: INTERACTION_EVENTS.savingStarted
      })
    );

    act(() => result.current.transplant.open());

    expect(result.current.transplant.phase).toBe(TRANSPLANT_PHASES.idle);
  });

  it('opens with the day of today', async () => {
    const result = setup();

    await openWithBoth(result);

    expect(result.current.transplant.phase).toBe('choosing');
    expect(result.current.transplant.draft?.day).toBe(TODAY);
  });

  it('goes from choosing to placing and back', async () => {
    const result = setup();
    await openPlacingInTarget(result);

    expect(result.current.transplant.phase).toBe('placing');
    act(() => result.current.transplant.backToChoosing());

    expect(result.current.transplant.phase).toBe('choosing');
  });

  it('does not leave the crops unplaced without a destination', async () => {
    const result = setup();
    await openWithBoth(result);

    act(() => result.current.transplant.leaveUnplaced());

    expect(result.current.transplant.phase).toBe(TRANSPLANT_PHASES.choosing);
    expect(mockedTransplant).not.toHaveBeenCalled();
  });

  it('submits from choosing without placing the crops', async () => {
    mockedTransplant.mockReturnValue(new Promise(() => undefined));
    const result = setup();
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(TARGET.id));

    act(() => result.current.transplant.leaveUnplaced());

    expect(result.current.transplant.phase).toBe('submitting');
    await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
    expect(mockedTransplant.mock.calls[0][0].items).toEqual([
      { id: 'lettuce', version: 1, bedId: TARGET.id },
      { id: 'onion', version: 1, bedId: TARGET.id }
    ]);
  });

  it('confirms from placing asking first about the crops left', async () => {
    mockedTransplant.mockReturnValue(new Promise(() => undefined));
    const result = setup();
    await openPlacingInTarget(result);

    act(() => result.current.transplant.confirm());
    expect(result.current.transplant.phase).toBe('placing');
    tapTarget(result, { x: 20, y: 50 });
    act(() => result.current.transplant.confirm());
    expect(result.current.transplant.phase).toBe('resolvingPending');
    act(() => result.current.transplant.keepPlacing());
    strokeTarget(result, { x: 80, y: 50 }, { x: 80, y: 80 });
    act(() => result.current.transplant.confirm());

    expect(result.current.transplant.phase).toBe('submitting');
  });

  it('goes back to idle after a success in the same location', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);

    act(() => result.current.transplant.confirm());

    await waitFor(() => expect(result.current.transplant.phase).toBe('idle'));
  });

  it.each(['choosing', 'placing'] as const)(
    'cancels from %s',
    async (phase) => {
      const result = setup();
      await openPlacingInTarget(result);
      if (phase === 'choosing')
        act(() => result.current.transplant.backToChoosing());

      act(() => result.current.transplant.cancel());

      expect(result.current.transplant.phase).toBe('idle');
      expect(result.current.transplant.draft).toBeNull();
    }
  );

  it('forgets the destination search when the action is cancelled', async () => {
    const result = setup();
    await openWithBoth(result);
    act(() => result.current.transplant.destinations.setSearch('patio'));

    act(() => result.current.transplant.cancel());

    expect(result.current.transplant.destinations.search).toBe('');
  });
});

describe('useLayoutTransplant view', () => {
  it('frames the destination when the placement starts', async () => {
    const result = setup();

    await openPlacingInTarget(result);

    expect(fitToView.mock.calls).toEqual([[[TARGET.id]]]);
  });

  it('keeps the view with a rejected day', async () => {
    const result = setup();
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(TARGET.id));
    act(() => result.current.transplant.setDay(''));

    act(() => result.current.transplant.startPlacing());

    expect(result.current.transplant.phase).toBe('choosing');
    expect(fitToView).not.toHaveBeenCalled();
  });

  it.each(['cancel', 'escape'] as const)(
    'goes back to the previous view on %s',
    async (exit) => {
      const result = setup();
      await openPlacingInTarget(result);

      act(() => result.current.transplant[exit]());

      expect(animateTo.mock.calls).toEqual([[PREVIOUS_VIEW]]);
    }
  );

  it('goes back to the previous view when the dialog is cancelled after placing', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    act(() => result.current.transplant.backToChoosing());
    expect(animateTo).not.toHaveBeenCalled();

    act(() => result.current.transplant.cancel());

    expect(animateTo.mock.calls).toEqual([[PREVIOUS_VIEW]]);
  });

  it('keeps the view after a success', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);

    act(() => result.current.transplant.confirm());

    await waitFor(() => expect(result.current.transplant.phase).toBe('idle'));
    expect(animateTo).not.toHaveBeenCalled();
    expect(fitToView).toHaveBeenCalledTimes(1);
  });

  it('does not go back to the view of the previous transplant', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);
    act(() => result.current.transplant.confirm());
    await waitFor(() => expect(result.current.transplant.phase).toBe('idle'));
    await openWithBoth(result);

    act(() => result.current.transplant.cancel());

    expect(result.current.transplant.phase).toBe('idle');
    expect(animateTo).not.toHaveBeenCalled();
  });

  it('keeps the view after a rejection', async () => {
    const result = setup();

    await rejectFromPlacing(result, new ApiError('Server error', 500));

    expect(result.current.transplant.phase).toBe('placing');
    expect(animateTo).not.toHaveBeenCalled();
    expect(fitToView).toHaveBeenCalledTimes(1);
  });

  it('frames the new destination after changing it', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    act(() => result.current.transplant.backToChoosing());
    act(() => result.current.transplant.chooseDestination(OTHER.id));

    act(() => result.current.transplant.startPlacing());

    expect(fitToView).toHaveBeenLastCalledWith([OTHER.id]);
  });

  it('offers to frame the destination only while placing', async () => {
    const result = setup();
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(TARGET.id));
    expect(result.current.transplant.frameDestination).toBeNull();
    act(() => result.current.transplant.startPlacing());
    fitToView.mockClear();

    act(() => result.current.transplant.frameDestination?.());

    expect(fitToView.mock.calls).toEqual([[[TARGET.id]]]);
  });
});

describe('useLayoutTransplant day', () => {
  it.each([
    ['', 'required'],
    ['2026-12-05', 'beforeEntry'],
    ['2026-12-22', 'afterToday']
  ])('rejects the day %s with %s', async (day, error) => {
    const result = setup();
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(TARGET.id));
    act(() => result.current.transplant.setDay(day));

    act(() => result.current.transplant.leaveUnplaced());

    expect(result.current.transplant.draft?.dayError).toBe(error);
    expect(mockedTransplant).not.toHaveBeenCalled();
  });

  it.each([
    ['the day the last crop entered', '2026-12-10'],
    ['today', TODAY]
  ])('accepts %s', async (_label, day) => {
    mockedTransplant.mockReturnValue(new Promise(() => undefined));
    const result = setup();
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(TARGET.id));
    act(() => result.current.transplant.setDay(day));

    act(() => result.current.transplant.leaveUnplaced());

    expect(result.current.transplant.draft?.dayError).toBeNull();
    await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
  });
});

describe('useLayoutTransplant placement', () => {
  it('distributes the pending crops on pointer up', async () => {
    const result = setup();
    await openPlacingInTarget(result);

    placeBoth(result);

    const placementState = result.current.transplant.draft?.placement;
    expect(placementState?.pending).toEqual([]);
    expect(placementState?.positions.get('lettuce')).toEqual({ x: 20, y: 50 });
    expect(result.current.transplant.canConfirm).toBe(true);
  });

  it('moves a placed crop and recomputes the conflicts', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);

    act(() =>
      result.current.transplant.placingGesture.dragPlaced('onion', {
        x: 22,
        y: 50
      })
    );

    const placementState = result.current.transplant.draft?.placement;
    expect(placementState?.positions.get('onion')).toEqual({ x: 22, y: 50 });
    expect(placementState?.conflicts.get('onion')).toBe('collision');
    expect(result.current.transplant.canConfirm).toBe(false);
  });

  it('returns an unplaced crop to the pending list', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);

    act(() => result.current.transplant.placingGesture.unplace('lettuce'));

    expect(result.current.transplant.draft?.placement.pending).toEqual([
      'lettuce'
    ]);
    expect(result.current.transplant.canConfirm).toBe(true);
  });

  it('cancels the gesture on the first escape and the phase on the second', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    act(() =>
      result.current.transplant.placingGesture.pointerDown({ x: 220, y: 50 })
    );

    act(() => result.current.transplant.escape());
    expect(result.current.transplant.phase).toBe('placing');
    act(() => result.current.transplant.escape());

    expect(result.current.transplant.phase).toBe('idle');
  });

  it('ignores a gesture outside the destination bed', async () => {
    const result = setup();
    await openPlacingInTarget(result);

    act(() =>
      result.current.transplant.placingGesture.pointerDown({ x: 420, y: 50 })
    );
    act(() => result.current.transplant.placingGesture.pointerUp());

    expect(result.current.transplant.draft?.placement.pending).toHaveLength(2);
  });

  it('keeps painting the placed crops while submitting', async () => {
    mockedTransplant.mockReturnValue(new Promise(() => undefined));
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);

    act(() => result.current.transplant.confirm());

    expect(result.current.transplant.phase).toBe('submitting');
    expect(
      result.current.transplant.layer?.placed.map((crop) => crop.id)
    ).toEqual(['lettuce', 'onion']);
  });

  it('ignores a gesture on the destination while choosing', async () => {
    const result = setup();
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(TARGET.id));

    placeBoth(result);

    expect(result.current.transplant.phase).toBe('choosing');
    expect(result.current.transplant.draft?.placement.pending).toHaveLength(2);
  });

  it('keeps the positions when the same destination is chosen again', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);
    act(() => result.current.transplant.backToChoosing());

    act(() => result.current.transplant.chooseDestination(TARGET.id));

    expect(result.current.transplant.draft?.placement.pending).toEqual([]);
    expect(result.current.transplant.draft?.placement.positions.size).toBe(2);
  });

  it('sends no positions when leaving unplaced the crops that were already placed', async () => {
    mockedTransplant.mockReturnValue(new Promise(() => undefined));
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);
    act(() => result.current.transplant.backToChoosing());

    act(() => result.current.transplant.leaveUnplaced());

    await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
    expect(mockedTransplant.mock.calls[0][0].items).toEqual([
      { id: 'lettuce', version: 1, bedId: TARGET.id },
      { id: 'onion', version: 1, bedId: TARGET.id }
    ]);
  });

  it('returns every crop to pending when the destination changes', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);
    act(() => result.current.transplant.backToChoosing());

    act(() => result.current.transplant.chooseDestination(OTHER.id));

    expect(result.current.transplant.draft?.placement.pending).toEqual([
      'lettuce',
      'onion'
    ]);
  });
});

describe('useLayoutTransplant success', () => {
  it('clears the selection and the history and announces the transplant', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);

    act(() => result.current.transplant.confirm());

    await waitFor(() =>
      expect(result.current.placement.selectedCropCount).toBe(0)
    );
    expect(result.current.placement.canUndo).toBe(false);
    expect(toastStore.getSnapshot().map((toast) => toast.message)).toContain(
      '2 plantas trasplantadas a Bancal grande'
    );
  });

  it('empties the redo history after a success', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    act(() => result.current.placement.setToolMode('select'));
    act(() => result.current.placement.selectCrop('lettuce'));
    act(() => result.current.placement.deleteSelectedCrops());
    act(() => result.current.placement.undo());
    expect(result.current.placement.hasChanges).toBe(false);
    expect(result.current.placement.canRedo).toBe(true);
    await openPlacingInTarget(result);
    placeBoth(result);

    act(() => result.current.transplant.confirm());

    await waitFor(() => expect(result.current.transplant.phase).toBe('idle'));
    expect(result.current.placement.canRedo).toBe(false);
  });
});

describe('useLayoutTransplant crops left', () => {
  const FOUR_OF_SIX = [
    { x: 10, y: 50 },
    { x: 45, y: 50 }
  ] as const;
  const sentItems = () => mockedTransplant.mock.calls[0][0].items;

  async function askAboutTheRest(
    result: Harness,
    cropIds: readonly string[] = SEEDLING_IDS
  ): Promise<void> {
    await openPlacingInTarget(result, cropIds);
    strokeTarget(result, ...FOUR_OF_SIX);
    act(() => toastStore.clearToasts());
    act(() => result.current.transplant.confirm());
  }

  it('does not confirm with a conflict', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);
    act(() =>
      result.current.transplant.placingGesture.dragPlaced('onion', {
        x: 22,
        y: 50
      })
    );

    act(() => result.current.transplant.confirm());

    expect(result.current.transplant.phase).toBe('placing');
    expect(mockedTransplant).not.toHaveBeenCalled();
  });

  it('keeps the placed crops in the plan during the question', async () => {
    const result = setup();

    await askAboutTheRest(result);

    expect(result.current.transplant.isPlacing).toBe(true);
    expect(result.current.transplant.layer?.placed).toHaveLength(4);
    expect(result.current.transplant.pendingOrigin).toBe('Semillero');
    expect(mockedTransplant).not.toHaveBeenCalled();
  });

  it('goes on placing with every crop where it was', async () => {
    const result = setup();
    await askAboutTheRest(result);
    const before = result.current.transplant.draft?.placement;

    act(() => result.current.transplant.keepPlacing());

    expect(result.current.transplant.phase).toBe('placing');
    expect(result.current.transplant.draft?.placement).toEqual(before);
  });

  it('leaves the rest in the source bed and selects it', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    await askAboutTheRest(result);

    act(() => result.current.transplant.resolvePending(PENDING_CHOICES.leave));

    await waitFor(() => expect(result.current.transplant.phase).toBe('idle'));
    expect(sentItems().map(({ id }) => id)).toEqual(SEEDLING_IDS.slice(0, 4));
    expect(sentItems().every(({ position }) => position)).toBe(true);
    expect([...result.current.placement.selectedCropIds]).toEqual(
      SEEDLING_IDS.slice(4)
    );
    expect(toastMessages()).toEqual([
      '4 plantas trasplantadas a Bancal grande. 2 siguen en Semillero'
    ]);
    expect(animateTo.mock.calls).toEqual([[PREVIOUS_VIEW]]);
  });

  it('brings the rest without a place and selects nothing', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    await askAboutTheRest(result);

    act(() => result.current.transplant.resolvePending(PENDING_CHOICES.bring));

    await waitFor(() => expect(result.current.transplant.phase).toBe('idle'));
    expect(sentItems().map(({ id }) => id)).toEqual(SEEDLING_IDS);
    expect(
      sentItems()
        .filter(({ position }) => !position)
        .map(({ id }) => id)
    ).toEqual(SEEDLING_IDS.slice(4));
    expect(result.current.placement.selectedCropCount).toBe(0);
    expect(toastMessages()).toEqual([
      '4 plantas trasplantadas a Bancal grande y 2 más sin colocar'
    ]);
    expect(animateTo).not.toHaveBeenCalled();
  });

  it.each(Object.values(PENDING_CHOICES))(
    'goes back to placing with the same crops when %s is rejected',
    async (choice) => {
      mockedTransplant.mockRejectedValue(
        conflictError({ conflictType: 'bounds', itemIndex: '1' })
      );
      const result = setup();
      await askAboutTheRest(result);
      const before = result.current.transplant.draft?.placement;

      act(() => result.current.transplant.resolvePending(choice));

      await waitFor(() =>
        expect(result.current.transplant.phase).toBe('placing')
      );
      expect(result.current.transplant.draft?.placement).toEqual(before);
      expect(result.current.transplant.draft?.failureMark).toEqual({
        cropIds: [SEEDLING_IDS[1]]
      });
    }
  );

  it.each(Object.values(PENDING_CHOICES))(
    'sends the same request again when %s is repeated after losing the network',
    async (choice) => {
      mockedTransplant.mockRejectedValue(new TypeError('Failed to fetch'));
      const result = setup();
      await askAboutTheRest(result);
      act(() => result.current.transplant.resolvePending(choice));
      await waitFor(() =>
        expect(result.current.transplant.phase).toBe('placing')
      );
      mockedTransplant.mockResolvedValue([]);

      act(() => result.current.transplant.confirm());
      act(() => result.current.transplant.resolvePending(choice));

      await waitFor(() => expect(result.current.transplant.phase).toBe('idle'));
      const [first, second] = mockedTransplant.mock.calls;
      expect(second).toEqual(first);
    }
  );
});

describe('useLayoutTransplant double presses', () => {
  const pressTwice = async (press: () => void): Promise<void> => {
    mockedTransplant.mockReturnValue(new Promise(() => undefined));
    act(() => {
      press();
      press();
    });
    await waitFor(() => expect(mockedTransplant).toHaveBeenCalled());
  };

  it('sends one request when the confirmation is pressed twice', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);

    await pressTwice(result.current.transplant.confirm);

    expect(mockedTransplant).toHaveBeenCalledTimes(1);
  });

  it('sends one request when the crops are left unplaced twice', async () => {
    const result = setup();
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(TARGET.id));

    await pressTwice(result.current.transplant.leaveUnplaced);

    expect(mockedTransplant).toHaveBeenCalledTimes(1);
  });

  it.each(Object.values(PENDING_CHOICES))(
    'sends one request when %s is answered twice',
    async (choice) => {
      const result = setup();
      await openPlacingInTarget(result);
      tapTarget(result, { x: 20, y: 50 });
      act(() => result.current.transplant.confirm());

      await pressTwice(() => result.current.transplant.resolvePending(choice));

      expect(mockedTransplant).toHaveBeenCalledTimes(1);
    }
  );
});

describe('useLayoutTransplant gestures on placed crops', () => {
  it('drags a placed crop to a new position', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);
    const gesture = () => result.current.transplant.placingGesture;

    act(() => gesture().pointerDown({ x: 220, y: 50 }));
    act(() => gesture().pointerMove({ x: 220, y: 80 }));
    act(() => gesture().pointerUp());

    expect(
      result.current.transplant.draft?.placement.positions.get('lettuce')
    ).toEqual({ x: 20, y: 80 });
  });

  it('returns a tapped placed crop to the pending list', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    placeBoth(result);

    tapTarget(result, { x: 20, y: 50 });

    expect(result.current.transplant.draft?.placement.pending).toEqual([
      'lettuce'
    ]);
  });
});

describe('useLayoutTransplant patterns', () => {
  const SHORT_STROKE = [
    { x: 10, y: 50 },
    { x: 45, y: 50 }
  ] as const;
  const candidatesOf = (result: Harness) =>
    result.current.transplant.layer?.candidates.map(({ position }) => position);

  it('previews the pattern under a fine pointer before any press', async () => {
    const result = setup();
    await openPlacingInTarget(result);

    hoverTarget(result, { x: 30, y: 50 });
    expect(candidatesOf(result)).toEqual([{ x: 30, y: 50 }]);
    act(() => result.current.transplant.placingGesture.hover(null));

    expect(candidatesOf(result)).toEqual([]);
    expect(result.current.transplant.layer?.directrix).toBeNull();
  });

  it('previews nothing over a crop already placed', async () => {
    const result = setup();
    await openPlacingInTarget(result, SEEDLING_IDS);
    tapTarget(result, { x: 30, y: 50 });

    hoverTarget(result, { x: 32, y: 50 });
    expect(result.current.transplant.layer?.directrix).toBeNull();
    hoverTarget(result, { x: 60, y: 50 });

    expect(candidatesOf(result)).toEqual([{ x: 60, y: 50 }]);
  });

  it('previews nothing while a placed crop is dragged', async () => {
    const result = setup();
    await openPlacingInTarget(result, SEEDLING_IDS);
    tapTarget(result, { x: 30, y: 50 });
    const gesture = () => result.current.transplant.placingGesture;

    act(() => gesture().pointerDown(inTarget({ x: 30, y: 50 })));
    act(() => gesture().pointerMove(inTarget({ x: 60, y: 50 })));

    expect(result.current.transplant.layer?.directrix).toBeNull();
    expect(candidatesOf(result)).toEqual([]);
  });

  it.each(Object.values(BRUSH_PATTERNS))(
    'previews and places nothing more in %s when every crop is placed',
    async (pattern) => {
      const result = setup();
      await openPlacingInTarget(result);
      placeBoth(result);
      act(() => result.current.transplant.setPattern(pattern));
      const placed = result.current.transplant.draft?.placement;

      hoverTarget(result, { x: 60, y: 20 });
      expect(result.current.transplant.layer?.directrix).toBeNull();
      strokeTarget(result, { x: 20, y: 20 }, { x: 80, y: 20 });

      expect(result.current.transplant.draft?.placement).toEqual(placed);
      expect(toastMessages()).toEqual([]);
    }
  );

  it('forgets the pointer when the placement ends', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    hoverTarget(result, { x: 30, y: 50 });

    act(() => result.current.transplant.backToChoosing());
    act(() => result.current.transplant.startPlacing());

    expect(result.current.transplant.layer?.directrix).toBeNull();
  });

  it('warns about the two crops left out of a stroke with room for four of six', async () => {
    const result = setup();
    await openPlacingInTarget(result, SEEDLING_IDS);

    strokeTarget(result, ...SHORT_STROKE);

    expect(result.current.transplant.draft?.placement.positions.size).toBe(4);
    expect(toastStore.getSnapshot()).toEqual([
      expect.objectContaining({
        message: 'Cultivos colocados: 4 de 6. Faltan 2.',
        variant: 'warning'
      })
    ]);
  });

  it('places one of six crops one by one without a warning', async () => {
    const result = setup();
    await openPlacingInTarget(result, SEEDLING_IDS);
    act(() => result.current.transplant.setPattern(BRUSH_PATTERNS.individual));

    tapTarget(result, { x: 30, y: 50 });

    expect(result.current.transplant.draft?.placement.positions.size).toBe(1);
    expect(toastMessages()).toEqual([]);
  });

  it('warns one by one only when the crop does not fit', async () => {
    const result = setup();
    await openPlacingInTarget(result, SEEDLING_IDS);
    act(() => result.current.transplant.setPattern(BRUSH_PATTERNS.individual));
    tapTarget(result, { x: 30, y: 50 });

    tapTarget(result, { x: 37, y: 50 });

    expect(toastMessages()).toEqual([
      'Ningún cultivo cabe en el trazo. Faltan 5.'
    ]);
  });

  it('keeps the placed crops when the pattern changes', async () => {
    const result = setup();
    await openPlacingInTarget(result, SEEDLING_IDS);
    strokeTarget(result, ...SHORT_STROKE);
    const before = result.current.transplant.draft?.placement;

    act(() =>
      result.current.transplant.setPattern(BRUSH_PATTERNS.staggeredTriangle)
    );

    expect(result.current.transplant.draft?.pattern).toBe(
      BRUSH_PATTERNS.staggeredTriangle
    );
    expect(result.current.transplant.draft?.placement).toEqual(before);
  });

  it('drops a cancelled stroke', async () => {
    const result = setup();
    await openPlacingInTarget(result);
    const gesture = () => result.current.transplant.placingGesture;

    act(() => gesture().pointerDown(inTarget({ x: 20, y: 50 })));
    act(() => gesture().cancel());
    act(() => gesture().pointerUp());

    expect(result.current.transplant.phase).toBe('placing');
    expect(result.current.transplant.draft?.placement.pending).toHaveLength(2);
  });
});

describe('useLayoutTransplant marked seeds', () => {
  function selectBoth(result: Harness): void {
    act(() =>
      result.current.placement.selectCropIds(new Set(['lettuce', 'onion']))
    );
  }

  it('adds and removes a seed with toggleSeed', () => {
    const result = setup();
    selectBoth(result);

    act(() => result.current.transplant.toggleSeed('onion'));
    expect([...result.current.transplant.markedSeedIds]).toEqual(['onion']);
    act(() => result.current.transplant.toggleSeed('onion'));

    expect(result.current.transplant.markedSeedIds.size).toBe(0);
  });

  it('clears the marked seeds when the selection changes', () => {
    const result = setup();
    selectBoth(result);
    act(() => result.current.transplant.toggleSeed('onion'));

    act(() => result.current.placement.selectCropIds(new Set(['onion'])));

    expect(result.current.transplant.markedSeedIds.size).toBe(0);
  });

  it('plans only the marked seeds', () => {
    const result = setup();
    selectBoth(result);

    act(() => result.current.transplant.toggleSeed('onion'));

    expect(result.current.transplant.plan.items.map((crop) => crop.id)).toEqual(
      ['onion']
    );
  });
});

describe('useLayoutTransplant to another location', () => {
  const FAR = buildBed({
    id: 'far',
    name: 'Maceta lejana',
    bedType: 'container',
    locationId: 'loc-2',
    location: { id: 'loc-2', name: 'Terraza' },
    position: { x: 0, y: 0 }
  });

  async function openTowardsFar(result: Harness): Promise<void> {
    mockedGetBedList.mockResolvedValue([...BEDS.map(apiBed), FAR]);
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(FAR.id));
  }

  it('does not start placing in another location', async () => {
    const result = setup();
    await openTowardsFar(result);

    act(() => result.current.transplant.startPlacing());

    expect(result.current.transplant.phase).toBe(TRANSPLANT_PHASES.choosing);
  });

  it('sends the request without positions', async () => {
    mockedTransplant.mockReturnValue(new Promise(() => undefined));
    const result = setup();
    await openTowardsFar(result);

    act(() => result.current.transplant.leaveUnplaced());

    await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
    expect(mockedTransplant.mock.calls[0][0].items).toEqual([
      { id: 'lettuce', version: 1, bedId: FAR.id },
      { id: 'onion', version: 1, bedId: FAR.id }
    ]);
  });

  it('announces that the crops have no place yet', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    await openTowardsFar(result);

    act(() => result.current.transplant.leaveUnplaced());

    await waitFor(() =>
      expect(toastMessages()).toEqual([
        '2 plantas trasplantadas a Maceta lejana, sin colocar'
      ])
    );
  });

  it('ends in done with the outcome and closes back to idle', async () => {
    mockedTransplant.mockResolvedValue([]);
    const result = setup();
    await openTowardsFar(result);

    act(() => result.current.transplant.leaveUnplaced());

    await waitFor(() => expect(result.current.transplant.phase).toBe('done'));
    expect(result.current.transplant.outcome).toEqual({
      count: 2,
      bedName: 'Maceta lejana',
      locationId: 'loc-2',
      locationName: 'Terraza',
      isElsewhere: true
    });
    act(() => result.current.transplant.closeResult());

    expect(result.current.transplant.phase).toBe('idle');
    expect(result.current.transplant.outcome).toBeNull();
  });
});

function conflictError(errors?: Record<string, string>): ApiError {
  const payload = buildSpatialConflictError(errors);
  return new ApiError(payload.message, 409, payload.errors);
}

function toastMessages(): readonly string[] {
  return toastStore.getSnapshot().map((toast) => toast.message);
}

async function rejectFromPlacing(
  result: Harness,
  error: unknown
): Promise<void> {
  mockedTransplant.mockRejectedValue(error);
  await openPlacingInTarget(result);
  placeBoth(result);
  act(() => result.current.transplant.confirm());
  await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
  await waitFor(() =>
    expect(result.current.transplant.phase).not.toBe('submitting')
  );
}

async function rejectFromChoosing(
  result: Harness,
  error: unknown
): Promise<void> {
  mockedTransplant.mockRejectedValue(error);
  await openWithBoth(result);
  act(() => result.current.transplant.chooseDestination(TARGET.id));
  act(() => result.current.transplant.leaveUnplaced());
  await waitFor(() =>
    expect(result.current.transplant.phase).not.toBe('submitting')
  );
}

describe('useLayoutTransplant rejections', () => {
  it('goes back to the previous phase keeping the destination, the day and the positions', async () => {
    const result = setup();

    await rejectFromPlacing(
      result,
      conflictError({ conflictType: 'bounds', itemIndex: '0' })
    );

    const draft = result.current.transplant.draft;
    expect(result.current.transplant.phase).toBe('placing');
    expect(draft?.destination?.id).toBe(TARGET.id);
    expect(draft?.day).toBe(TODAY);
    expect(draft?.placement.positions.size).toBe(2);
  });

  it('marks the day with a server error', async () => {
    const result = setup();

    await rejectFromChoosing(
      result,
      new ApiError('Validation failed', 400, { transplantedAt: 'Invalid' })
    );

    expect(result.current.transplant.phase).toBe('choosing');
    expect(result.current.transplant.draft?.dayError).toBe('server');
    expect(toastMessages()).toEqual([]);
  });

  it('forgets the failure when another destination is chosen', async () => {
    const result = setup();
    await rejectFromPlacing(
      result,
      conflictError({ conflictType: 'bounds', itemIndex: '1' })
    );
    act(() => result.current.transplant.backToChoosing());

    act(() => result.current.transplant.chooseDestination(OTHER.id));

    expect(result.current.transplant.draft?.failure).toBeNull();
    expect(result.current.transplant.draft?.failureMark).toBeNull();
  });

  it('goes back to choosing without the destination when it is gone', async () => {
    const result = setup();

    await rejectFromPlacing(result, new ApiError('Not found', 404));

    expect(result.current.transplant.phase).toBe('choosing');
    expect(result.current.transplant.draft?.destination).toBeNull();
    expect(
      destinationsOf(result.current.transplant.destinations.groups).map(
        (destination) => destination.id
      )
    ).not.toContain(TARGET.id);
  });

  it.each([
    ['a spatial conflict', conflictError({ conflictType: 'existing' })],
    ['a changed crop', new PreconditionFailedError()],
    ['a server error', new ApiError('Server error', 500)]
  ])('never retries after %s', async (_label, error) => {
    const result = setup();

    await rejectFromChoosing(result, error);

    await waitFor(() => expect(toastMessages()).not.toHaveLength(0));
    expect(mockedTransplant).toHaveBeenCalledTimes(1);
  });
});

describe('useLayoutTransplant rejection feedback', () => {
  it.each([
    [
      conflictError({ conflictType: 'concurrentModification' }),
      'Un bancal cambió en otro sitio. Revisa el plano.'
    ],
    [
      new PreconditionFailedError(),
      'Un cultivo cambió en otro sitio. Revisa la selección.'
    ]
  ])('warns after the reload resolves', async (error, message) => {
    const { result, client } = setupWithClient();
    let finishReload: () => void = () => undefined;
    const reload = new Promise<void>((resolve) => {
      finishReload = resolve;
    });
    const invalidate = vi
      .spyOn(client, 'invalidateQueries')
      .mockReturnValue(reload);
    mockedTransplant.mockRejectedValue(error);
    await openWithBoth(result);
    act(() => result.current.transplant.chooseDestination(TARGET.id));

    act(() => result.current.transplant.leaveUnplaced());
    await waitFor(() => expect(invalidate).toHaveBeenCalled());

    expect(toastMessages()).not.toContain(message);
    await act(async () => finishReload());
    await waitFor(() => expect(toastMessages()).toContain(message));
    expect(
      toastStore.getSnapshot().find((toast) => toast.message === message)
        ?.variant
    ).toBe('warning');
  });

  it('shows a persistent toast that names each rejected field', async () => {
    const result = setup();

    await rejectFromChoosing(
      result,
      new ApiError('Validation failed', 400, {
        'items.0.position': 'Invalid',
        'items.1.version': 'Invalid'
      })
    );

    const toast = toastStore
      .getSnapshot()
      .find((item) => item.message.startsWith('El servidor rechazó'));
    expect(toast).toMatchObject({
      message:
        'El servidor rechazó estos campos: items.0.position, items.1.version',
      variant: 'error',
      duration: 0
    });
  });

  it('marks the crop that falls out of the destination', async () => {
    const result = setup();

    await rejectFromPlacing(
      result,
      conflictError({ conflictType: 'bounds', itemIndex: '1' })
    );

    expect(result.current.transplant.draft?.failureMark).toEqual({
      cropIds: ['onion']
    });
  });

  it('marks the crop and the destination crop it collides with', async () => {
    const result = setup();

    await rejectFromPlacing(
      result,
      conflictError({
        conflictType: 'existing',
        itemIndex: '0',
        collidingWithCropId: 'pepper'
      })
    );

    expect(result.current.transplant.draft?.failureMark).toEqual({
      cropIds: ['lettuce'],
      collidingCropId: 'pepper'
    });
  });

  it('marks the two transplanted crops that collide with each other', async () => {
    const result = setup();

    await rejectFromPlacing(
      result,
      conflictError({
        conflictType: 'internal',
        itemIndex: '0',
        collidingWithIndex: '1'
      })
    );

    expect(result.current.transplant.draft?.failureMark).toEqual({
      cropIds: ['lettuce', 'onion']
    });
  });

  it('marks a crop that is no longer living in its source bed', async () => {
    const result = setup();

    await rejectFromChoosing(result, conflictError({ cropId: 'onion' }));

    const marked = result.current.placement.markedCropsByBed
      .get(SOURCE.id)
      ?.find((crop) => crop.id === 'onion');
    expect(marked?.saveConflict).toBe('offending');
    expect(toastMessages()).toContain(
      'Un cultivo ya está cosechado o muerto. Quítalo de la selección.'
    );
  });
});
