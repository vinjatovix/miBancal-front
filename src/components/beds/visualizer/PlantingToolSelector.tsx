import type { JSX } from 'react';

import LayoutGlyph, { type LayoutGlyphName } from '../layout/LayoutGlyph';
import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import type { PlantingToolMode } from '../../../types/PlantInstance/brushSelectionTypes';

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
  readonly shortcutKey: I18nKey;
}

const TOOLS: readonly ToolOption[] = [
  {
    key: 'select',
    glyph: 'cursor',
    labelKey: 'bed.placement.tool_select_short',
    fullLabelKey: 'bed.placement.tool_select',
    shortcutKey: 'bed.layout.key_v'
  },
  {
    key: 'brush',
    glyph: 'brush',
    labelKey: 'bed.placement.tool_brush_short',
    fullLabelKey: 'bed.placement.tool_brush',
    shortcutKey: 'bed.layout.key_b'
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
        const name = `${t(tool.fullLabelKey)} (${t(tool.shortcutKey)})`;
        return (
          <button
            key={tool.key}
            type="button"
            className={`planting-tool-selector__button ${
              isActive ? 'is-active' : ''
            }`}
            aria-pressed={isActive}
            aria-label={name}
            title={name}
            disabled={disabled}
            onClick={() => onSelectMode(tool.key)}
          >
            <LayoutGlyph name={tool.glyph} />
            <span className="planting-tool-selector__label">
              {t(tool.labelKey)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
