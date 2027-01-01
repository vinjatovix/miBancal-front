import type { JSX, RefObject } from 'react';

import { t } from '../../../i18n/core/t';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import LayersPopoverButton, {
  type LayersPopoverButtonProps
} from '../visualizer/LayersPopoverButton';
import LayoutGlyph from './LayoutGlyph';
import ShortcutKey from './shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from './shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from './shortcuts/shortcutVocabulary';

import './layoutFloatingToolDock.css';

export interface LayoutFloatingToolDockProps {
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onFitToScreen: () => void;
  readonly canUndo: boolean;
  readonly onUndo: () => void;
  readonly canRedo: boolean;
  readonly onRedo: () => void;
  readonly isFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
  readonly layersProps: LayersPopoverButtonProps;
  readonly layersTriggerRef?: RefObject<HTMLButtonElement | null>;
  readonly className?: string;
}

export default function LayoutFloatingToolDock({
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  canUndo,
  onUndo,
  canRedo,
  onRedo,
  isFullscreen,
  onToggleFullscreen,
  layersProps,
  layersTriggerRef,
  className
}: LayoutFloatingToolDockProps): JSX.Element {
  return (
    <div
      className={
        className
          ? `layout-floating-tool-dock ${className}`
          : 'layout-floating-tool-dock'
      }
      role="toolbar"
      aria-label={t('bed.layout.floating_tools_label')}
    >
      <button
        type="button"
        className="layout-floating-tool-dock__button"
        aria-label={t('bed.layout.zoom_in')}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.zoomIn)}
        title={t('bed.layout.zoom_in')}
        onClick={onZoomIn}
      >
        <LayoutGlyph name="zoom-in" />
        <ShortcutKey id={LAYOUT_SHORTCUT_IDS.zoomIn} />
      </button>
      <button
        type="button"
        className="layout-floating-tool-dock__button"
        aria-label={t('bed.layout.zoom_out')}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.zoomOut)}
        title={t('bed.layout.zoom_out')}
        onClick={onZoomOut}
      >
        <LayoutGlyph name="zoom-out" />
        <ShortcutKey id={LAYOUT_SHORTCUT_IDS.zoomOut} />
      </button>
      <button
        type="button"
        className="layout-floating-tool-dock__button"
        aria-label={t('bed.layout.reset_view')}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.fitToView)}
        title={t('bed.layout.reset_view')}
        onClick={onFitToScreen}
      >
        <LayoutGlyph name="fit" />
        <ShortcutKey id={LAYOUT_SHORTCUT_IDS.fitToView} />
      </button>

      <span className="layout-floating-tool-dock__divider" aria-hidden="true" />

      <LockableButton
        className="layout-floating-tool-dock__button"
        aria-label={t('location.layout.touch.undo')}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.undo)}
        title={t('location.layout.touch.undo')}
        onClick={onUndo}
        disabled={!canUndo}
      >
        <LayoutGlyph name="undo" />
        <ShortcutKey id={LAYOUT_SHORTCUT_IDS.undo} />
      </LockableButton>
      <LockableButton
        className="layout-floating-tool-dock__button"
        aria-label={t('location.layout.touch.redo')}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.redo)}
        title={t('location.layout.touch.redo')}
        onClick={onRedo}
        disabled={!canRedo}
      >
        <LayoutGlyph name="redo" />
        <ShortcutKey id={LAYOUT_SHORTCUT_IDS.redo} />
      </LockableButton>

      <span className="layout-floating-tool-dock__divider" aria-hidden="true" />

      <span className="layout-floating-tool-dock__layers">
        <LayersPopoverButton
          {...layersProps}
          triggerRef={layersTriggerRef}
          isMobile
        />
      </span>

      <button
        type="button"
        className="layout-floating-tool-dock__button"
        aria-label={
          isFullscreen
            ? t('bed.visualizer.fullscreen_exit')
            : t('bed.visualizer.fullscreen_enter')
        }
        title={
          isFullscreen
            ? t('bed.visualizer.fullscreen_exit')
            : t('bed.visualizer.fullscreen_enter')
        }
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.fullscreen)}
        aria-pressed={isFullscreen}
        onClick={onToggleFullscreen}
      >
        <LayoutGlyph name={isFullscreen ? 'fullscreen-exit' : 'fullscreen'} />
        <ShortcutKey id={LAYOUT_SHORTCUT_IDS.fullscreen} />
      </button>
    </div>
  );
}
