import type { JSX } from 'react';

import { t } from '../../../i18n/core/t';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import LayoutGlyph, { type LayoutGlyphName } from './LayoutGlyph';

import './layoutControls.css';

export interface SnapToggleProps {
  readonly enabled: boolean;
  readonly onToggle: () => void;
  readonly glyph: LayoutGlyphName;
  readonly secondaryGlyph?: LayoutGlyphName;
  readonly label?: string;
  readonly shortLabel?: string;
  readonly iconOnly?: boolean;
}

export default function SnapToggle({
  enabled,
  onToggle,
  glyph,
  secondaryGlyph,
  label,
  shortLabel,
  iconOnly = false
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
    </LockableButton>
  );
}
