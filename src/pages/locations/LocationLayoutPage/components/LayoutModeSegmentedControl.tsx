import { useCallback, useRef, type JSX, type KeyboardEvent } from 'react';

import LayoutGlyph, {
  type LayoutGlyphName
} from '../../../../components/beds/layout/LayoutGlyph';
import ShortcutKey from '../../../../components/beds/layout/shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import {
  LAYOUT_SHORTCUT_IDS,
  type LayoutShortcutId
} from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';

import './layoutModeSegmentedControl.css';

export interface LayoutModeSegmentedControlProps {
  readonly mode: LayoutMode;
  readonly onChange: (mode: LayoutMode) => void;
  readonly disabled?: boolean;
}

interface ModeOption {
  readonly key: LayoutMode;
  readonly labelKey: I18nKey;
  readonly glyph: LayoutGlyphName;
  readonly shortcut: LayoutShortcutId;
}

const MODES: readonly ModeOption[] = [
  {
    key: LAYOUT_MODES.read,
    labelKey: 'bed.layout.mode_view',
    glyph: 'eye',
    shortcut: LAYOUT_SHORTCUT_IDS.readMode
  },
  {
    key: LAYOUT_MODES.position,
    labelKey: 'bed.layout.mode_position_short',
    glyph: 'move',
    shortcut: LAYOUT_SHORTCUT_IDS.positionMode
  },
  {
    key: LAYOUT_MODES.plants,
    labelKey: 'bed.layout.mode_plants',
    glyph: 'seed',
    shortcut: LAYOUT_SHORTCUT_IDS.plantsMode
  }
];

export default function LayoutModeSegmentedControl({
  mode,
  onChange,
  disabled = false
}: LayoutModeSegmentedControlProps): JSX.Element {
  const radioRefs = useRef<Map<LayoutMode, HTMLButtonElement>>(new Map());

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, currentIndex: number): void => {
      let nextIndex: number;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        nextIndex = (currentIndex + 1) % MODES.length;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        nextIndex = (currentIndex - 1 + MODES.length) % MODES.length;
      } else {
        return;
      }
      const nextMode = MODES[nextIndex].key;
      onChange(nextMode);
      radioRefs.current.get(nextMode)?.focus();
    },
    [onChange]
  );

  return (
    <div
      className="layout-mode-segmented-control"
      role="radiogroup"
      aria-label={t('bed.layout.designer_mode_group')}
    >
      {MODES.map((item, index) => {
        const isChecked = mode === item.key;
        return (
          <LockableButton
            key={item.key}
            ref={(el) => {
              if (el) radioRefs.current.set(item.key, el);
              else radioRefs.current.delete(item.key);
            }}
            role="radio"
            aria-checked={isChecked}
            aria-keyshortcuts={ariaKeyShortcuts(item.shortcut)}
            tabIndex={isChecked ? 0 : -1}
            disabled={disabled}
            className={`layout-mode-segmented-control__item ${
              isChecked ? 'is-active' : ''
            }`}
            onClick={() => onChange(item.key)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            <LayoutGlyph name={item.glyph} />
            <span>{t(item.labelKey)}</span>
            <ShortcutKey id={item.shortcut} />
          </LockableButton>
        );
      })}
    </div>
  );
}
