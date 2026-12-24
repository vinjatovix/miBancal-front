import { describe, expect, it } from 'vitest';

import { ITEM_KINDS } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { reduceInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionState
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { BRUSH_PATTERNS } from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  buildBrushState,
  buildCatalogDragState,
  buildMarqueeState,
  buildPositionState,
  buildReadState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState,
  buildUnplacedStrokeState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem();
const brushPattern = BRUSH_PATTERNS.doubleRow;
const item = { kind: ITEM_KINDS.bed, id: 'bed-2' } as const;

const mark = (
  state: LayoutInteractionState,
  unplacedInBed: ReadonlySet<string> = new Set(['crop-1', 'crop-2'])
) =>
  reduceInteraction(state, {
    type: INTERACTION_EVENTS.unplacedCropsMarked,
    bedId: item.id,
    cropIds: ['crop-2'],
    unplacedInBed
  });

describe('marking an unplaced crop', () => {
  it.each([
    ['select', buildSelectState],
    ['brush', buildBrushState]
  ])(
    'goes from the %s tool to the brush without a plant',
    (_tool, buildState) => {
      expect(mark(buildState({ plant, brushPattern }))).toEqual(
        buildBrushState({
          item,
          brushPattern,
          selectedCropIds: new Set(['crop-2'])
        })
      );
    }
  );

  it('adds the crop to the selection and changes the selected bed', () => {
    const state = buildBrushState({
      item: { kind: ITEM_KINDS.bed, id: 'bed-1' },
      selectedCropIds: new Set(['crop-1'])
    });

    expect(mark(state)).toEqual(
      buildBrushState({ item, selectedCropIds: new Set(['crop-1', 'crop-2']) })
    );
  });

  it('marks several crops at once', () => {
    const state = buildBrushState({ selectedCropIds: new Set(['crop-3']) });

    expect(
      reduceInteraction(state, {
        type: INTERACTION_EVENTS.unplacedCropsMarked,
        bedId: item.id,
        cropIds: ['crop-1', 'crop-2'],
        unplacedInBed: new Set(['crop-1', 'crop-2', 'crop-3'])
      })
    ).toEqual(
      buildBrushState({
        item,
        selectedCropIds: new Set(['crop-3', 'crop-1', 'crop-2'])
      })
    );
  });

  it('drops the marks of the other beds', () => {
    const state = buildBrushState({
      selectedCropIds: new Set(['crop-1', 'other-bed-crop'])
    });

    expect(mark(state)).toEqual(
      buildBrushState({ item, selectedCropIds: new Set(['crop-1', 'crop-2']) })
    );
  });

  it('drops the placed crops from the selection', () => {
    const state = buildSelectState({
      selectedCropIds: new Set(['crop-1', 'placed-1', 'placed-2'])
    });

    expect(mark(state)).toEqual(
      buildBrushState({ item, selectedCropIds: new Set(['crop-1', 'crop-2']) })
    );
  });

  it.each([
    ['reading', buildReadState()],
    ['positioning', buildPositionState()],
    ['transplanting', buildTransplantState()],
    ['dragging a plant from the catalog', buildCatalogDragState()],
    ['drawing a marquee', buildMarqueeState()],
    ['drawing a sowing stroke', buildStrokeState()],
    ['drawing a stroke of marked crops', buildUnplacedStrokeState()]
  ])('changes nothing while %s', (_situation, state) => {
    expect(mark(state)).toBe(state);
  });
});
