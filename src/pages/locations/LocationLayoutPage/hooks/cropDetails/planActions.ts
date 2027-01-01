import type { LayoutMode } from '../../../../../components/beds/layout/utils/layoutTypes';
import type {
  BrushPatternType,
  PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { CropGrowthStatus } from '../../../../../types/PlantInstance/PlantInstance';
import type { PlantListItem } from '../../../../../types/Plants/Plant';

type CropIds = ReadonlySet<string>;

export const PLAN_ACTIONS = {
  save: 'save',
  changeSelection: 'changeSelection',
  markUnplaced: 'markUnplaced',
  changeMode: 'changeMode',
  changeTool: 'changeTool',
  choosePlant: 'choosePlant',
  transplant: 'transplant',
  retire: 'retire',
  thinHole: 'thinHole',
  duplicate: 'duplicate',
  delete: 'delete',
  closeSheet: 'closeSheet',
  moveCrops: 'moveCrops',
  dropPlant: 'dropPlant',
  changeStatus: 'changeStatus',
  undo: 'undo'
} as const;

export type DropPlant = (
  onPlaced: (cropIds: readonly string[]) => void
) => void;

export type PlanAction =
  | { readonly kind: typeof PLAN_ACTIONS.save }
  | {
      readonly kind: typeof PLAN_ACTIONS.changeSelection;
      readonly ids: CropIds;
    }
  | {
      readonly kind: typeof PLAN_ACTIONS.markUnplaced;
      readonly bedId: string;
      readonly cropIds: readonly string[];
    }
  | { readonly kind: typeof PLAN_ACTIONS.changeMode; readonly mode: LayoutMode }
  | {
      readonly kind: typeof PLAN_ACTIONS.changeTool;
      readonly tool: PlantingToolMode;
      readonly pattern?: BrushPatternType;
    }
  | {
      readonly kind: typeof PLAN_ACTIONS.choosePlant;
      readonly plant: PlantListItem;
    }
  | { readonly kind: typeof PLAN_ACTIONS.transplant }
  | { readonly kind: typeof PLAN_ACTIONS.retire }
  | {
      readonly kind: typeof PLAN_ACTIONS.thinHole;
      readonly seedId: string;
      readonly keepIds?: CropIds;
    }
  | { readonly kind: typeof PLAN_ACTIONS.duplicate }
  | {
      readonly kind: typeof PLAN_ACTIONS.delete;
      readonly seedId?: string;
      readonly keepIds?: CropIds;
    }
  | {
      readonly kind: typeof PLAN_ACTIONS.closeSheet;
      readonly onClosed?: () => void;
    }
  | {
      readonly kind: typeof PLAN_ACTIONS.moveCrops;
      readonly move: () => void;
    }
  | {
      readonly kind: typeof PLAN_ACTIONS.dropPlant;
      readonly drop: DropPlant;
    }
  | {
      readonly kind: typeof PLAN_ACTIONS.changeStatus;
      readonly status: CropGrowthStatus;
    }
  | { readonly kind: typeof PLAN_ACTIONS.undo };

export interface PlanCommands {
  readonly save: () => void;
  readonly changeSelection: (ids: CropIds) => void;
  readonly markUnplaced: (bedId: string, cropIds: readonly string[]) => void;
  readonly changeMode: (mode: LayoutMode) => void;
  readonly changeTool: (
    tool: PlantingToolMode,
    pattern?: BrushPatternType
  ) => void;
  readonly choosePlant: (plant: PlantListItem) => void;
  readonly transplant: () => void;
  readonly retire: () => void;
  readonly thinHole: (seedId: string, keepIds?: CropIds) => void;
  readonly duplicate: () => void;
  readonly delete: (seedId?: string, keepIds?: CropIds) => void;
  readonly closeSheet: () => void;
  readonly dropPlant: (drop: DropPlant) => void;
  readonly changeStatus: (status: CropGrowthStatus) => void;
  readonly undo: () => void;
}

export type RequestPlanAction = (action: PlanAction) => void;

export function runPlanAction(
  action: PlanAction,
  commands: PlanCommands
): void {
  switch (action.kind) {
    case PLAN_ACTIONS.changeSelection:
      commands.changeSelection(action.ids);
      return;
    case PLAN_ACTIONS.markUnplaced:
      commands.markUnplaced(action.bedId, action.cropIds);
      return;
    case PLAN_ACTIONS.changeMode:
      commands.changeMode(action.mode);
      return;
    case PLAN_ACTIONS.changeTool:
      commands.changeTool(action.tool, action.pattern);
      return;
    case PLAN_ACTIONS.choosePlant:
      commands.choosePlant(action.plant);
      return;
    case PLAN_ACTIONS.thinHole:
      commands.thinHole(action.seedId, action.keepIds);
      return;
    case PLAN_ACTIONS.delete:
      commands.delete(action.seedId, action.keepIds);
      return;
    case PLAN_ACTIONS.moveCrops:
      action.move();
      return;
    case PLAN_ACTIONS.dropPlant:
      commands.dropPlant(action.drop);
      return;
    case PLAN_ACTIONS.changeStatus:
      commands.changeStatus(action.status);
      return;
    case PLAN_ACTIONS.closeSheet:
      commands.closeSheet();
      action.onClosed?.();
      return;
    default:
      commands[action.kind]();
  }
}
