import type { JSX, ReactNode } from 'react';

import LayoutBrushPatternBar from '../../../../components/beds/layout/LayoutBrushPatternBar';
import LayoutGlyph from '../../../../components/beds/layout/LayoutGlyph';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';
import type { BrushPatternType } from '../../../../types/PlantInstance/brushSelectionTypes';

import './touchPlan.css';

export interface PlacingPattern {
  readonly active: BrushPatternType;
  readonly isLocked: boolean;
  readonly onChoose: (pattern: BrushPatternType) => void;
}

export interface PlacingUndo {
  readonly isEnabled: boolean;
  readonly onUndo?: () => void;
}

export interface TouchPlacingToolsProps {
  readonly pattern: PlacingPattern | null;
  readonly undo: PlacingUndo | null;
  readonly helpButton: ReactNode;
  readonly isFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
}

export default function TouchPlacingTools({
  pattern,
  undo,
  helpButton,
  isFullscreen,
  onToggleFullscreen
}: TouchPlacingToolsProps): JSX.Element {
  return (
    <div className="touch-plan-bottom">
      <div className="touch-plan-bar touch-plan-bar--placing">
        {helpButton}
        {pattern && (
          <LayoutBrushPatternBar
            activePattern={pattern.active}
            onSelectPattern={pattern.onChoose}
            disabled={pattern.isLocked}
            isMobile
          />
        )}
        {undo && (
          <LockableButton
            className="touch-plan-bar__button"
            aria-label={t('location.layout.touch.undo')}
            disabled={!undo.isEnabled}
            onClick={undo.onUndo}
          >
            <LayoutGlyph name="undo" />
          </LockableButton>
        )}
        <button
          type="button"
          className="touch-plan-bar__button"
          aria-label={
            isFullscreen
              ? t('bed.visualizer.fullscreen_exit')
              : t('bed.visualizer.fullscreen_enter')
          }
          onClick={onToggleFullscreen}
        >
          <LayoutGlyph name={isFullscreen ? 'fullscreen-exit' : 'fullscreen'} />
        </button>
      </div>
    </div>
  );
}
