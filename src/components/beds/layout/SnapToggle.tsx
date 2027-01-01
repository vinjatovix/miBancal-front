import type { JSX } from 'react';

import { t } from '../../../i18n/core/t';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import LayoutGlyph, { type LayoutGlyphName } from './LayoutGlyph';
import ShortcutKey from './shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from './shortcuts/shortcutMatching';
import type { LayoutShortcutId } from './shortcuts/shortcutVocabulary';

import './layoutControls.css';

export interface SnapToggleProps {
  readonly enabled: boolean;
  readonly onToggle: () => void;
  readonly glyph: LayoutGlyphName;
  readonly secondaryGlyph?: LayoutGlyphName;
  readonly label?: string;
  readonly shortLabel?: string;
  readonly iconOnly?: boolean;
  readonly shortcut?: LayoutShortcutId;
}

export default function SnapToggle({
  enabled,
  onToggle,
  glyph,
  secondaryGlyph,
  label,
  shortLabel,
  iconOnly = false,
  shortcut
}: SnapToggleProps): JSX.Element {
  const resolvedLabel = label ?? t('bed.layout.snap_label');

  return (
    <LockableButton
      className={
        iconOnly
          ? 'layout-snap-icon-toggle layout-snap-icon-toggle--icon-only'
          : 'layout-snap-icon-toggle'
      }
      role="switch"
      aria-checked={enabled}
      aria-label={resolvedLabel}
      aria-keyshortcuts={shortcut && ariaKeyShortcuts(shortcut)}
      title={resolvedLabel}
      onClick={onToggle}
    >
      <span className="layout-snap-icon-toggle__icons">
        <LayoutGlyph name={glyph} />
        {secondaryGlyph && <LayoutGlyph name={secondaryGlyph} />}
      </span>
      {shortLabel && !iconOnly && (
        <span className="layout-snap-icon-toggle__label">{shortLabel}</span>
      )}
      {shortcut && !iconOnly && <ShortcutKey id={shortcut} />}
    </LockableButton>
  );
}
