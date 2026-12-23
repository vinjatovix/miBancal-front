import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../components/beds/layout/utils/layoutTypes';
import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../types/PlantInstance/brushSelectionTypes';

import './layoutGestureHints.css';

export interface LayoutGestureHintsProps {
  readonly mode: LayoutMode;
  readonly toolMode: PlantingToolMode;
  readonly onOpenHelp: () => void;
}

type HintKey =
  | 'location.layout.touch.hint_read'
  | 'location.layout.touch.hint_position'
  | 'location.layout.touch.hint_plant_select'
  | 'location.layout.touch.hint_plant_brush';

function hintKey(mode: LayoutMode, toolMode: PlantingToolMode): HintKey {
  if (mode === LAYOUT_MODES.read) return 'location.layout.touch.hint_read';
  if (mode === LAYOUT_MODES.position)
    return 'location.layout.touch.hint_position';
  return toolMode === PLANTING_TOOLS.select
    ? 'location.layout.touch.hint_plant_select'
    : 'location.layout.touch.hint_plant_brush';
}

export default function LayoutGestureHints({
  mode,
  toolMode,
  onOpenHelp
}: LayoutGestureHintsProps): JSX.Element {
  return (
    <div className="layout-gesture-hints">
      <output className="layout-gesture-hints__text">
        {t(hintKey(mode, toolMode))}
      </output>
      <button
        type="button"
        className="layout-gesture-hints__help"
        onClick={onOpenHelp}
        aria-label={t('location.layout.touch.help_button')}
      >
        ?
      </button>
    </div>
  );
}
