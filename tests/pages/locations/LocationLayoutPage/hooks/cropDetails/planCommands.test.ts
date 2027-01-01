import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  CROP_DETAILS_STATUSES,
  type CropDetailsStatus
} from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { PlanCommands } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/planActions';
import { buildPlanCommands } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/planCommands';
import { selectedCropIdsOf } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import type { LayoutInteractionState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { SAVE_PHASES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { useLayoutInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useSeedAndMarkCommands } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useSeedAndMarkCommands';
import type { UnplacedCrop } from '../../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildMarqueeGesture } from '../../../../../fixtures/interactionGestureFixtures';
import { buildSelectState } from '../../../../../fixtures/layoutInteractionFixtures';
import { omitKeys } from '../../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';

function duplicateWith(status: CropDetailsStatus) {
  const duplicateSelectedCrops = vi.fn();
  const notify = vi.fn();
  buildPlanCommands({
    interaction: { getState: () => buildSelectState() },
    frameBed: vi.fn(),
    placement: {
      cropDetails: { status },
      retirement: {},
      duplicateSelectedCrops
    } as never,
    transplant: { open: vi.fn(), block: null },
    changeMode: vi.fn(),
    closeSheet: vi.fn(),
    notify,
    isMobile: false
  }).duplicate();
  return { duplicateSelectedCrops, notify };
}

describe('buildPlanCommands duplicating', () => {
  it('explains the block when the data loads again', () => {
    const { duplicateSelectedCrops, notify } = duplicateWith(
      CROP_DETAILS_STATUSES.loading
    );

    expect(duplicateSelectedCrops).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledExactlyOnceWith(
      'Espera a que carguen los datos del cultivo'
    );
  });

  it.each([CROP_DETAILS_STATUSES.ready, CROP_DETAILS_STATUSES.error])(
    'duplicates with the data in the status %s',
    (status) => {
      const { duplicateSelectedCrops, notify } = duplicateWith(status);

      expect(duplicateSelectedCrops).toHaveBeenCalledTimes(1);
      expect(notify).not.toHaveBeenCalled();
    }
  );
});

function unplacedIn(bedId: string, ...ids: readonly string[]) {
  return ids.map((id) =>
    omitKeys(buildCropPlacementItem({ id, bedId }), ['position'])
  );
}

const UNPLACED_BY_BED: ReadonlyMap<string, readonly UnplacedCrop[]> = new Map([
  ['bed-1', unplacedIn('bed-1', 'lettuce-1', 'lettuce-2')],
  ['bed-2', unplacedIn('bed-2', 'garlic-1')]
]);

function marking(initialState: LayoutInteractionState = buildSelectState()) {
  const framed: { bedId: string; marked: readonly string[] }[] = [];
  const { result } = renderHook(() => {
    const interaction = useLayoutInteraction(initialState);
    const { markUnplaced } = useSeedAndMarkCommands({
      interaction,
      effectiveUnplacedByBed: UNPLACED_BY_BED,
      removeCrops: vi.fn(),
      selectCropIds: vi.fn()
    });
    const marked = selectedCropIdsOf(interaction.state);
    return {
      marked,
      commands: buildPlanCommands({
        interaction,
        frameBed: (bedId) =>
          framed.push({
            bedId,
            marked: [...selectedCropIdsOf(interaction.getState())]
          }),
        placement: {
          retirement: {},
          markUnplaced,
          clearSelection: vi.fn(),
          selectCropIds: vi.fn(),
          undo: vi.fn(),
          selectedUnplacedCrops: [...UNPLACED_BY_BED.values()]
            .flat()
            .filter(({ id }) => marked.has(id))
        } as never,
        transplant: { open: vi.fn(), block: null },
        changeMode: vi.fn(),
        closeSheet: vi.fn(),
        notify: vi.fn(),
        isMobile: false
      })
    };
  });
  return {
    framed,
    marked: () => [...result.current.marked],
    run: (command: (commands: PlanCommands) => void) =>
      act(() => command(result.current.commands))
  };
}

describe('buildPlanCommands marking unplaced crops', () => {
  it('frames the bed once, after marking, when nothing was marked', () => {
    const { framed, run } = marking();

    run(({ markUnplaced }) => markUnplaced('bed-1', ['lettuce-1']));

    expect(framed).toEqual([{ bedId: 'bed-1', marked: ['lettuce-1'] }]);
  });

  it('frames the other bed when the marks change of bed', () => {
    const { framed, run } = marking();
    run(({ markUnplaced }) => markUnplaced('bed-1', ['lettuce-1']));

    run(({ markUnplaced }) => markUnplaced('bed-2', ['garlic-1']));

    expect(framed.map(({ bedId }) => bedId)).toEqual(['bed-1', 'bed-2']);
  });

  it('keeps the view when the bed already has a mark', () => {
    const { framed, marked, run } = marking();
    run(({ markUnplaced }) => markUnplaced('bed-1', ['lettuce-1']));

    run(({ markUnplaced }) => markUnplaced('bed-1', ['lettuce-2']));

    expect(marked()).toEqual(['lettuce-1', 'lettuce-2']);
    expect(framed).toHaveLength(1);
  });

  it.each([
    ['the plan is being saved', { saving: SAVE_PHASES.saving }],
    ['a gesture is in progress', { gesture: buildMarqueeGesture() }]
  ])('keeps the view when %s', (_reason, overrides) => {
    const { framed, marked, run } = marking(buildSelectState(overrides));

    run(({ markUnplaced }) => markUnplaced('bed-1', ['lettuce-1']));

    expect(marked()).toEqual([]);
    expect(framed).toEqual([]);
  });

  it('keeps the view when the selection changes or a step is undone', () => {
    const { framed, run } = marking();

    run(({ changeSelection }) => changeSelection(new Set(['lettuce-1'])));
    run(({ changeSelection }) => changeSelection(new Set()));
    run(({ undo }) => undo());

    expect(framed).toEqual([]);
  });
});
