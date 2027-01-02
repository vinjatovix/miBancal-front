import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../../components/beds/layout/utils/layoutTypes';
import { TOUCH_SHEETS, type TouchSheet } from './touchSheets';

export const TOUCH_BARS = {
  none: 'none',
  rest: 'rest',
  selection: 'selection',
  placing: 'placing'
} as const;

export type TouchBar = (typeof TOUCH_BARS)[keyof typeof TOUCH_BARS];

export interface TouchSurfaceInput {
  readonly mode: LayoutMode;
  readonly isPlacing: boolean;
  readonly hasSelection: boolean;
  readonly hasPlant: boolean;
  readonly unplacedCropCount: number;
  readonly unplacedItemCount: number;
  readonly isDirty: boolean;
}

export interface TouchSurfaces {
  readonly topBar: TouchBar;
  readonly bottomBar: TouchBar;
  readonly offersCatalog: boolean;
  readonly offersNewCrop: boolean;
  readonly unplacedCropCount: number;
  readonly unplacedItemCount: number;
  readonly offersSave: boolean;
  readonly locksHistory: boolean;
}

const HIDDEN_ACTIONS = {
  offersCatalog: false,
  offersNewCrop: false,
  unplacedCropCount: 0,
  unplacedItemCount: 0,
  offersSave: false,
  locksHistory: true
} as const;

export function touchSurfacesFor(input: TouchSurfaceInput): TouchSurfaces {
  if (input.isPlacing) {
    return {
      ...HIDDEN_ACTIONS,
      topBar: TOUCH_BARS.placing,
      bottomBar: TOUCH_BARS.placing
    };
  }
  if (input.hasSelection) {
    return {
      ...HIDDEN_ACTIONS,
      topBar: TOUCH_BARS.rest,
      bottomBar: TOUCH_BARS.selection,
      offersSave: input.isDirty,
      locksHistory: false
    };
  }
  const isPlanting = input.mode === LAYOUT_MODES.plants;
  const unplacedItemCount = isPlanting ? 0 : input.unplacedItemCount;
  const hasActions = isPlanting || unplacedItemCount > 0 || input.isDirty;
  return {
    topBar: TOUCH_BARS.rest,
    bottomBar: hasActions ? TOUCH_BARS.rest : TOUCH_BARS.none,
    offersCatalog: isPlanting,
    offersNewCrop: isPlanting && input.hasPlant,
    unplacedCropCount: isPlanting ? input.unplacedCropCount : 0,
    unplacedItemCount,
    offersSave: input.isDirty,
    locksHistory: false
  };
}

export function isSheetOffered(
  sheet: TouchSheet,
  surfaces: TouchSurfaces
): boolean {
  switch (sheet) {
    case TOUCH_SHEETS.catalog:
      return surfaces.offersCatalog;
    case TOUCH_SHEETS.newCrop:
      return surfaces.offersNewCrop;
    case TOUCH_SHEETS.unplacedCrops:
      return surfaces.unplacedCropCount > 0;
    case TOUCH_SHEETS.unplacedItems:
      return surfaces.unplacedItemCount > 0;
    case TOUCH_SHEETS.layers:
      return surfaces.topBar === TOUCH_BARS.rest;
    case TOUCH_SHEETS.help:
      return true;
    case TOUCH_SHEETS.selectionActions:
      return surfaces.bottomBar === TOUCH_BARS.selection;
  }
}
