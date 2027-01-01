import {
  SHORTCUT_SCOPES,
  type ShortcutScope
} from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import {
  ITEM_KINDS,
  LAYOUT_MODES,
  type ItemKind
} from '../../../../components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../types/PlantInstance/brushSelectionTypes';
import {
  SOWING_TASKS,
  type LayoutInteractionState,
  type PlantsActivity,
  type PositionActivity,
  type ToolWork,
  type TransplantStage
} from './interaction/layoutInteractionTypes';
import { gestureOf } from './interaction/sowingWork';
import { TRANSPLANT_PHASES } from './transplantSession';

export interface ShortcutConditions {
  readonly isPlanVisible: boolean;
  readonly isPatternBarVisible: boolean;
}

type Scopes = readonly ShortcutScope[];

export const GENERAL_SCOPES: Scopes = [
  SHORTCUT_SCOPES.modes,
  SHORTCUT_SCOPES.viewport,
  SHORTCUT_SCOPES.save,
  SHORTCUT_SCOPES.escape
];
export const TRANSPLANT_PLACING_SCOPES: Scopes = [
  SHORTCUT_SCOPES.viewport,
  SHORTCUT_SCOPES.escape
];
const AT_REST: Scopes = [
  ...GENERAL_SCOPES,
  SHORTCUT_SCOPES.history,
  SHORTCUT_SCOPES.panels
];
const READING: Scopes = [
  ...GENERAL_SCOPES,
  SHORTCUT_SCOPES.panels,
  SHORTCUT_SCOPES.addMenu
];
const POSITIONING: Scopes = [
  ...AT_REST,
  SHORTCUT_SCOPES.addMenu,
  SHORTCUT_SCOPES.snaps
];
const PLAN_TRANSPLANT: Scopes = [
  ...TRANSPLANT_PLACING_SCOPES,
  SHORTCUT_SCOPES.panels
];
const SOWING: Scopes = [...AT_REST, SHORTCUT_SCOPES.tools];

const POSITION_ITEM: Readonly<Record<ItemKind, Scopes>> = {
  [ITEM_KINDS.none]: [],
  [ITEM_KINDS.bed]: [SHORTCUT_SCOPES.positionBed],
  [ITEM_KINDS.greenhouse]: [SHORTCUT_SCOPES.positionGreenhouse]
};

function when(isActive: boolean, scope: ShortcutScope): Scopes {
  return isActive ? [scope] : [];
}

function positionScopes({ gesture }: PositionActivity, item: ItemKind): Scopes {
  return gesture ? GENERAL_SCOPES : [...POSITIONING, ...POSITION_ITEM[item]];
}

function toolScopes(
  work: ToolWork,
  hasSelection: boolean,
  isPatternBarVisible: boolean
): Scopes {
  if (gestureOf(work)) return [...GENERAL_SCOPES, SHORTCUT_SCOPES.tools];
  if (work.kind === PLANTING_TOOLS.select) {
    return [
      ...SOWING,
      SHORTCUT_SCOPES.select,
      ...when(hasSelection, SHORTCUT_SCOPES.selectedCrops)
    ];
  }
  return [
    ...SOWING,
    ...when(isPatternBarVisible, SHORTCUT_SCOPES.brushPatterns),
    ...when(hasSelection, SHORTCUT_SCOPES.brushCrops)
  ];
}

function transplantScopes(
  stage: TransplantStage,
  isPatternBarVisible: boolean
): Scopes {
  switch (stage.phase) {
    case TRANSPLANT_PHASES.choosing:
    case TRANSPLANT_PHASES.resolvingPending:
    case TRANSPLANT_PHASES.done:
      return [];
    case TRANSPLANT_PHASES.placing:
      return [
        ...(stage.track ? TRANSPLANT_PLACING_SCOPES : PLAN_TRANSPLANT),
        ...when(isPatternBarVisible, SHORTCUT_SCOPES.brushPatterns)
      ];
    case TRANSPLANT_PHASES.submitting:
      return stage.from === TRANSPLANT_PHASES.placing
        ? PLAN_TRANSPLANT
        : [SHORTCUT_SCOPES.escape];
  }
}

function plantsScopes(
  { work, selectedCropIds }: PlantsActivity,
  isPatternBarVisible: boolean
): Scopes {
  switch (work.kind) {
    case SOWING_TASKS.catalogDrag:
      return [];
    case SOWING_TASKS.transplant:
      return transplantScopes(work.stage, isPatternBarVisible);
    case PLANTING_TOOLS.select:
    case PLANTING_TOOLS.brush:
      return toolScopes(work, selectedCropIds.size > 0, isPatternBarVisible);
  }
}

export function scopesFor(
  { activity, item }: LayoutInteractionState,
  { isPlanVisible, isPatternBarVisible }: ShortcutConditions
): Scopes {
  if (!isPlanVisible) return [];
  switch (activity.mode) {
    case LAYOUT_MODES.read:
      return [
        ...READING,
        ...when(item.kind === ITEM_KINDS.bed, SHORTCUT_SCOPES.readBed)
      ];
    case LAYOUT_MODES.position:
      return positionScopes(activity, item.kind);
    case LAYOUT_MODES.plants:
      return plantsScopes(activity, isPatternBarVisible);
  }
}
