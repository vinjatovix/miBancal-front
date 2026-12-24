import type { Coordinates } from '../../../../../types/PlantInstance/PlantInstance';
import type { PlacementEntry } from '../useLayoutDraft';

export const ITEM_GESTURES = {
  itemDrag: 'itemDrag',
  bedRotation: 'bedRotation'
} as const;

export const SOWING_GESTURES = {
  marquee: 'marquee',
  groupDrag: 'groupDrag',
  stroke: 'stroke',
  unplacedStroke: 'unplacedStroke'
} as const;

export type ItemGesture =
  | {
      readonly kind: typeof ITEM_GESTURES.itemDrag;
      readonly from: readonly PlacementEntry[];
    }
  | {
      readonly kind: typeof ITEM_GESTURES.bedRotation;
      readonly from: PlacementEntry;
    };

export interface MarqueeGesture {
  readonly kind: typeof SOWING_GESTURES.marquee;
  readonly bedId: string;
  readonly start: Coordinates;
  readonly current: Coordinates;
  readonly previousSelection: ReadonlySet<string>;
}

export interface GroupDragGesture {
  readonly kind: typeof SOWING_GESTURES.groupDrag;
  readonly bedId: string;
  readonly startLocal: Coordinates;
  readonly cropIds: ReadonlySet<string>;
  readonly displacement: Coordinates;
  readonly previousSelection: ReadonlySet<string>;
}

export interface StrokeGesture {
  readonly kind: typeof SOWING_GESTURES.stroke;
  readonly bedId: string;
  readonly start: Coordinates;
  readonly current: Coordinates;
}

export interface UnplacedStrokeGesture {
  readonly kind: typeof SOWING_GESTURES.unplacedStroke;
  readonly bedId: string;
  readonly cropIds: ReadonlySet<string>;
  readonly start: Coordinates;
  readonly current: Coordinates;
}

export type SowingGesture =
  MarqueeGesture | GroupDragGesture | StrokeGesture | UnplacedStrokeGesture;
