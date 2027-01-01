import type { JSX } from 'react';

import LayoutGlyph, { type LayoutGlyphName } from '../layout/LayoutGlyph';
import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../types/PlantInstance/brushSelectionTypes';
import ShortcutKey from '../layout/shortcuts/ShortcutKey';
import {
  ariaKeyShortcuts,
  shortcutLabel
} from '../layout/shortcuts/shortcutMatching';
import {
  LAYOUT_SHORTCUT_IDS,
  type LayoutShortcutId
} from '../layout/shortcuts/shortcutVocabulary';

import './plantingToolSelector.css';

export interface PlantingToolSelectorProps {
  readonly activeMode: PlantingToolMode;
  readonly onSelectMode: (mode: PlantingToolMode) => void;
  readonly disabled?: boolean;
}

interface ToolOption {
  readonly key: PlantingToolMode;
  readonly glyph: LayoutGlyphName;
  readonly labelKey: I18nKey;
  readonly fullLabelKey: I18nKey;
  readonly shortcut: LayoutShortcutId;
}

const TOOLS: readonly ToolOption[] = [
  {
    key: PLANTING_TOOLS.select,
    glyph: 'cursor',
    labelKey: 'bed.placement.tool_select_short',
    fullLabelKey: 'bed.placement.tool_select',
    shortcut: LAYOUT_SHORTCUT_IDS.selectTool
  },
  {
    key: PLANTING_TOOLS.brush,
    glyph: 'brush',
    labelKey: 'bed.placement.tool_brush_short',
    fullLabelKey: 'bed.placement.tool_brush',
    shortcut: LAYOUT_SHORTCUT_IDS.brushTool
  }
];

export default function PlantingToolSelector({
  activeMode,
  onSelectMode,
  disabled = false
}: PlantingToolSelectorProps): JSX.Element {
  return (
    <div
      className="planting-tool-selector"
      role="toolbar"
      aria-label={t('bed.placement.tools_toolbar_label')}
    >
      {TOOLS.map((tool) => {
        const isActive = activeMode === tool.key;
        const name = `${t(tool.fullLabelKey)} (${shortcutLabel(tool.shortcut)})`;
        return (
          <LockableButton
            key={tool.key}
            className={`planting-tool-selector__button ${
              isActive ? 'is-active' : ''
            }`}
            aria-pressed={isActive}
            aria-label={name}
            aria-keyshortcuts={ariaKeyShortcuts(tool.shortcut)}
            title={name}
            disabled={disabled}
            onClick={() => onSelectMode(tool.key)}
          >
            <LayoutGlyph name={tool.glyph} />
            <span className="planting-tool-selector__label">
              {t(tool.labelKey)}
            </span>
            <ShortcutKey id={tool.shortcut} />
          </LockableButton>
        );
      })}
    </div>
  );
}
