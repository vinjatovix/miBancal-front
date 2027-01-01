import type { JSX, ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import {
  BRUSH_PATTERNS,
  type BrushPatternType
} from '../../../types/PlantInstance/brushSelectionTypes';
import LayoutGlyph, { type LayoutGlyphName } from './LayoutGlyph';
import ShortcutKey from './shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from './shortcuts/shortcutMatching';
import {
  LAYOUT_SHORTCUT_IDS,
  type LayoutShortcutId
} from './shortcuts/shortcutVocabulary';

import './layoutBrushPatternBar.css';

export interface LayoutBrushPatternBarProps {
  readonly activePattern: BrushPatternType;
  readonly onSelectPattern: (pattern: BrushPatternType) => void;
  readonly disabled?: boolean;
  readonly isMobile?: boolean;
  readonly dayField?: ReactNode;
}

interface PatternOption {
  readonly key: BrushPatternType;
  readonly labelKey: I18nKey;
  readonly glyph: LayoutGlyphName;
  readonly shortcut: LayoutShortcutId;
}

const PATTERNS: readonly PatternOption[] = [
  {
    key: BRUSH_PATTERNS.individual,
    labelKey: 'bed.placement.tool_single_plant_short',
    glyph: 'seed',
    shortcut: LAYOUT_SHORTCUT_IDS.individualPattern
  },
  {
    key: BRUSH_PATTERNS.singleRow,
    labelKey: 'bed.placement.brush_single_row',
    glyph: 'row-single',
    shortcut: LAYOUT_SHORTCUT_IDS.singleRowPattern
  },
  {
    key: BRUSH_PATTERNS.doubleRow,
    labelKey: 'bed.placement.brush_double_row',
    glyph: 'row-double',
    shortcut: LAYOUT_SHORTCUT_IDS.doubleRowPattern
  },
  {
    key: BRUSH_PATTERNS.staggeredTriangle,
    labelKey: 'bed.placement.brush_staggered_triangle',
    glyph: 'row-staggered',
    shortcut: LAYOUT_SHORTCUT_IDS.staggeredPattern
  }
];

export default function LayoutBrushPatternBar({
  activePattern,
  onSelectPattern,
  disabled = false,
  isMobile = false,
  dayField
}: LayoutBrushPatternBarProps): JSX.Element {
  return (
    <div
      className={
        isMobile
          ? 'layout-brush-pattern-bar layout-brush-pattern-bar--mobile'
          : 'layout-brush-pattern-bar'
      }
      role="toolbar"
      aria-label={t('bed.placement.tool_brush')}
    >
      {!isMobile && (
        <span className="layout-brush-pattern-bar__label">
          {t('bed.placement.brush_pattern_label')}
        </span>
      )}
      <fieldset
        className="layout-brush-pattern-bar__options"
        aria-label={t('bed.placement.tool_brush')}
      >
        {PATTERNS.map((pattern) => {
          const isActive = activePattern === pattern.key;
          const label = t(pattern.labelKey);
          return (
            <LockableButton
              key={pattern.key}
              className={`layout-brush-pattern-bar__option ${
                isActive ? 'is-active' : ''
              }`}
              aria-pressed={isActive}
              aria-label={label}
              aria-keyshortcuts={ariaKeyShortcuts(pattern.shortcut)}
              title={label}
              disabled={disabled}
              onClick={() => onSelectPattern(pattern.key)}
            >
              <LayoutGlyph name={pattern.glyph} />
              <span className={isMobile ? 'sr-only' : undefined}>{label}</span>
              <ShortcutKey id={pattern.shortcut} />
            </LockableButton>
          );
        })}
      </fieldset>
      {dayField}
    </div>
  );
}
