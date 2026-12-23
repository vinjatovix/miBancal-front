import type {
  LAYOUT_MODES,
  LayoutMode
} from '../../../../../components/beds/layout/utils/layoutTypes';
import type {
  BrushPatternType,
  PLANTING_TOOLS,
  PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { PlantListItem } from '../../../../../types/Plants/Plant';

export const ITEM_KINDS = {
  none: 'none',
  bed: 'bed',
  greenhouse: 'greenhouse'
} as const;

export const INTERACTION_EVENTS = {
  modeChanged: 'modeChanged',
  itemSelected: 'itemSelected',
  selectToolChosen: 'selectToolChosen',
  brushSelected: 'brushSelected',
  plantSingleChosen: 'plantSingleChosen',
  patternChosen: 'patternChosen',
  plantChosen: 'plantChosen',
  plantReleased: 'plantReleased',
  cropsSelected: 'cropsSelected'
} as const;

export type ItemSelection =
  | { readonly kind: typeof ITEM_KINDS.none }
  | { readonly kind: typeof ITEM_KINDS.bed; readonly id: string }
  | { readonly kind: typeof ITEM_KINDS.greenhouse; readonly id: string };

export interface ReadActivity {
  readonly mode: typeof LAYOUT_MODES.read;
  readonly sowingTool: PlantingToolMode;
}

export interface PositionActivity {
  readonly mode: typeof LAYOUT_MODES.position;
  readonly sowingTool: PlantingToolMode;
}

export interface SelectWork {
  readonly kind: typeof PLANTING_TOOLS.select;
  readonly plant: PlantListItem | null;
}

export interface BrushWork {
  readonly kind: typeof PLANTING_TOOLS.brush;
  readonly plant: PlantListItem | null;
}

export interface PlantSingleWork {
  readonly kind: typeof PLANTING_TOOLS.plantSingle;
  readonly plant: PlantListItem | null;
}

export type SowingWork = SelectWork | BrushWork | PlantSingleWork;

export interface PlantsActivity {
  readonly mode: typeof LAYOUT_MODES.plants;
  readonly selectedCropIds: ReadonlySet<string>;
  readonly work: SowingWork;
}

export interface LayoutInteractionState {
  readonly item: ItemSelection;
  readonly brushPattern: BrushPatternType;
  readonly activity: ReadActivity | PositionActivity | PlantsActivity;
}

export type SowingEvent =
  | { readonly type: typeof INTERACTION_EVENTS.selectToolChosen }
  | {
      readonly type: typeof INTERACTION_EVENTS.brushSelected;
      readonly pattern?: BrushPatternType;
    }
  | { readonly type: typeof INTERACTION_EVENTS.plantSingleChosen }
  | {
      readonly type: typeof INTERACTION_EVENTS.patternChosen;
      readonly pattern: BrushPatternType;
    }
  | {
      readonly type: typeof INTERACTION_EVENTS.plantChosen;
      readonly plant: PlantListItem;
    }
  | { readonly type: typeof INTERACTION_EVENTS.plantReleased }
  | {
      readonly type: typeof INTERACTION_EVENTS.cropsSelected;
      readonly ids: ReadonlySet<string>;
    };

export type LayoutInteractionEvent =
  | {
      readonly type: typeof INTERACTION_EVENTS.modeChanged;
      readonly mode: LayoutMode;
    }
  | {
      readonly type: typeof INTERACTION_EVENTS.itemSelected;
      readonly item: ItemSelection;
    }
  | SowingEvent;
