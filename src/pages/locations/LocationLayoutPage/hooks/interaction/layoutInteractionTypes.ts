import type {
  ITEM_KINDS,
  LAYOUT_MODES,
  LayoutMode
} from '../../../../../components/beds/layout/utils/layoutTypes';
import type {
  BrushPatternType,
  PLANTING_TOOLS,
  PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { Coordinates } from '../../../../../types/PlantInstance/PlantInstance';
import type { PlantListItem } from '../../../../../types/Plants/Plant';
import type {
  GestureTrack,
  TRANSPLANT_PHASES,
  TransplantOriginPhase,
  TransplantOutcome,
  TransplantSession
} from '../transplantSession';
import type {
  GroupDragGesture,
  ItemGesture,
  MarqueeGesture,
  SOWING_GESTURES,
  StrokeGesture,
  UnplacedStrokeGesture
} from './gestureTypes';
import type { SavePhase } from './savePhases';

export const SOWING_TASKS = {
  catalogDrag: 'catalogDrag',
  transplant: 'transplant'
} as const;

export const INTERACTION_EVENTS = {
  modeChanged: 'modeChanged',
  itemSelected: 'itemSelected',
  selectToolChosen: 'selectToolChosen',
  brushSelected: 'brushSelected',
  patternChosen: 'patternChosen',
  plantChosen: 'plantChosen',
  plantReleased: 'plantReleased',
  cropsSelected: 'cropsSelected',
  unplacedCropsMarked: 'unplacedCropsMarked',
  itemGestureStarted: 'itemGestureStarted',
  itemGestureEnded: 'itemGestureEnded',
  sowingGestureStarted: 'sowingGestureStarted',
  sowingGestureMoved: 'sowingGestureMoved',
  sowingGestureEnded: 'sowingGestureEnded',
  gestureCancelled: 'gestureCancelled',
  catalogDragStarted: 'catalogDragStarted',
  catalogDragEnded: 'catalogDragEnded',
  transplantStageChanged: 'transplantStageChanged',
  transplantClosed: 'transplantClosed',
  elementsLost: 'elementsLost',
  savingStarted: 'savingStarted',
  savePhaseChanged: 'savePhaseChanged'
} as const;

export type LayoutItem =
  | { readonly kind: typeof ITEM_KINDS.bed; readonly id: string }
  | { readonly kind: typeof ITEM_KINDS.greenhouse; readonly id: string };

export type ItemSelection =
  { readonly kind: typeof ITEM_KINDS.none } | LayoutItem;

export interface ReadActivity {
  readonly mode: typeof LAYOUT_MODES.read;
  readonly sowingTool: PlantingToolMode;
}

export interface PositionActivity {
  readonly mode: typeof LAYOUT_MODES.position;
  readonly sowingTool: PlantingToolMode;
  readonly gesture: ItemGesture | null;
}

export interface SelectWork {
  readonly kind: typeof PLANTING_TOOLS.select;
  readonly plant: PlantListItem | null;
  readonly gesture: MarqueeGesture | GroupDragGesture | null;
}

export type BrushWork =
  | {
      readonly kind: typeof PLANTING_TOOLS.brush;
      readonly plant: PlantListItem | null;
      readonly gesture: null;
    }
  | {
      readonly kind: typeof PLANTING_TOOLS.brush;
      readonly plant: PlantListItem;
      readonly gesture: StrokeGesture;
    }
  | {
      readonly kind: typeof PLANTING_TOOLS.brush;
      readonly plant: null;
      readonly gesture: UnplacedStrokeGesture;
    };

export interface CatalogDragWork {
  readonly kind: typeof SOWING_TASKS.catalogDrag;
  readonly dragged: PlantListItem;
  readonly tool: PlantingToolMode;
  readonly plant: PlantListItem | null;
}

export type TransplantStage =
  | {
      readonly phase: typeof TRANSPLANT_PHASES.choosing;
      readonly session: TransplantSession;
    }
  | {
      readonly phase: typeof TRANSPLANT_PHASES.placing;
      readonly session: TransplantSession;
      readonly track: GestureTrack | null;
    }
  | {
      readonly phase: typeof TRANSPLANT_PHASES.resolvingPending;
      readonly session: TransplantSession;
    }
  | {
      readonly phase: typeof TRANSPLANT_PHASES.submitting;
      readonly session: TransplantSession;
      readonly from: TransplantOriginPhase;
    }
  | {
      readonly phase: typeof TRANSPLANT_PHASES.done;
      readonly outcome: TransplantOutcome;
    };

export interface TransplantWork {
  readonly kind: typeof SOWING_TASKS.transplant;
  readonly plant: PlantListItem | null;
  readonly stage: TransplantStage;
}

export type ToolWork = SelectWork | BrushWork;

export type SowingWork = ToolWork | CatalogDragWork | TransplantWork;

export interface PlantsActivity {
  readonly mode: typeof LAYOUT_MODES.plants;
  readonly selectedCropIds: ReadonlySet<string>;
  readonly work: SowingWork;
}

export interface LayoutInteractionState {
  readonly item: ItemSelection;
  readonly brushPattern: BrushPatternType;
  readonly activity: ReadActivity | PositionActivity | PlantsActivity;
  readonly saving: SavePhase;
}

export type SowingEvent =
  | { readonly type: typeof INTERACTION_EVENTS.selectToolChosen }
  | {
      readonly type: typeof INTERACTION_EVENTS.brushSelected;
      readonly pattern?: BrushPatternType;
    }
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
    }
  | {
      readonly type: typeof INTERACTION_EVENTS.unplacedCropsMarked;
      readonly bedId: string;
      readonly cropIds: readonly string[];
      readonly unplacedInBed: ReadonlySet<string>;
    };

export type ItemEvent =
  | {
      readonly type: typeof INTERACTION_EVENTS.itemSelected;
      readonly item: ItemSelection;
    }
  | {
      readonly type: typeof INTERACTION_EVENTS.itemGestureStarted;
      readonly item: LayoutItem;
      readonly gesture: ItemGesture;
    }
  | { readonly type: typeof INTERACTION_EVENTS.itemGestureEnded };

export type SowingGestureStartedEvent =
  | {
      readonly type: typeof INTERACTION_EVENTS.sowingGestureStarted;
      readonly gesture:
        MarqueeGesture | GroupDragGesture | UnplacedStrokeGesture;
    }
  | {
      readonly type: typeof INTERACTION_EVENTS.sowingGestureStarted;
      readonly gesture: StrokeGesture;
      readonly plant: PlantListItem;
    };

export type SowingGestureMovedEvent =
  | {
      readonly type: typeof INTERACTION_EVENTS.sowingGestureMoved;
      readonly kind:
        | typeof SOWING_GESTURES.marquee
        | typeof SOWING_GESTURES.stroke
        | typeof SOWING_GESTURES.unplacedStroke;
      readonly current: Coordinates;
    }
  | {
      readonly type: typeof INTERACTION_EVENTS.sowingGestureMoved;
      readonly kind: typeof SOWING_GESTURES.groupDrag;
      readonly displacement: Coordinates;
    };

export type SowingGestureEvent =
  | SowingGestureStartedEvent
  | SowingGestureMovedEvent
  | { readonly type: typeof INTERACTION_EVENTS.sowingGestureEnded };

export type TaskEvent =
  | {
      readonly type: typeof INTERACTION_EVENTS.catalogDragStarted;
      readonly plant: PlantListItem;
    }
  | { readonly type: typeof INTERACTION_EVENTS.catalogDragEnded }
  | {
      readonly type: typeof INTERACTION_EVENTS.transplantStageChanged;
      readonly stage: TransplantStage;
    }
  | {
      readonly type: typeof INTERACTION_EVENTS.transplantClosed;
      readonly clearsSelection: boolean;
    };

export interface LostElements {
  readonly bedIds: ReadonlySet<string>;
  readonly greenhouseIds: ReadonlySet<string>;
  readonly cropIds: ReadonlySet<string>;
}

export type SavingEvent =
  | { readonly type: typeof INTERACTION_EVENTS.savingStarted }
  | {
      readonly type: typeof INTERACTION_EVENTS.savePhaseChanged;
      readonly phase: SavePhase;
    };

export type LayoutPlanEvent =
  | {
      readonly type: typeof INTERACTION_EVENTS.modeChanged;
      readonly mode: LayoutMode;
    }
  | { readonly type: typeof INTERACTION_EVENTS.gestureCancelled }
  | ({
      readonly type: typeof INTERACTION_EVENTS.elementsLost;
    } & LostElements)
  | ItemEvent
  | SowingEvent
  | SowingGestureEvent
  | TaskEvent;

export type LayoutInteractionEvent = LayoutPlanEvent | SavingEvent;
