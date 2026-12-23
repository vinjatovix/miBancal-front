import {
  ITEM_GESTURES,
  SOWING_GESTURES,
  type CropDragGesture,
  type GroupDragGesture,
  type ItemGesture,
  type MarqueeGesture,
  type StrokeGesture
} from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import type { PlacementEntry } from '../../src/pages/locations/LocationLayoutPage/hooks/useLayoutDraft';

export function buildPlacementEntry(id = 'bed-1'): PlacementEntry {
  return { id, placement: { position: { x: 0, y: 0 }, rotation: 0 } };
}

export function buildItemDragGesture(id = 'bed-1'): ItemGesture {
  return { kind: ITEM_GESTURES.itemDrag, from: [buildPlacementEntry(id)] };
}

export function buildBedRotationGesture(id = 'bed-1'): ItemGesture {
  return { kind: ITEM_GESTURES.bedRotation, from: buildPlacementEntry(id) };
}

export function buildMarqueeGesture(
  overrides: Partial<MarqueeGesture> = {}
): MarqueeGesture {
  return {
    kind: SOWING_GESTURES.marquee,
    bedId: 'bed-1',
    start: { x: 0, y: 0 },
    current: { x: 10, y: 10 },
    previousSelection: new Set(),
    ...overrides
  };
}

export function buildGroupDragGesture(
  overrides: Partial<GroupDragGesture> = {}
): GroupDragGesture {
  return {
    kind: SOWING_GESTURES.groupDrag,
    bedId: 'bed-1',
    startLocal: { x: 0, y: 0 },
    cropIds: new Set(['crop-1']),
    displacement: { x: 0, y: 0 },
    previousSelection: new Set(),
    ...overrides
  };
}

export function buildCropDragGesture(
  overrides: Partial<CropDragGesture> = {}
): CropDragGesture {
  return {
    kind: SOWING_GESTURES.cropDrag,
    cropId: 'crop-1',
    bedId: 'bed-1',
    start: { x: 0, y: 0 },
    previousSelection: new Set(),
    ...overrides
  };
}

export function buildStrokeGesture(
  overrides: Partial<StrokeGesture> = {}
): StrokeGesture {
  return {
    kind: SOWING_GESTURES.stroke,
    bedId: 'bed-1',
    start: { x: 0, y: 0 },
    current: { x: 10, y: 0 },
    ...overrides
  };
}
