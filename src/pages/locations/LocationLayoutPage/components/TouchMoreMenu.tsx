import { useId, useRef, type JSX } from 'react';

import { handleBedActionsMenuKeyDown } from '../../../../components/beds/layout/bedActionsMenuKeyboard';
import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import {
  LAYOUT_SHORTCUT_IDS,
  type LayoutShortcutId
} from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import Icon from '../../../../shared/components/Icon/Icon';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';
import { useTopBarMenu } from '../hooks/useTopBarMenu';

import './layoutAddMenu.css';
import './touchPlan.css';

interface ToggleOption {
  readonly isOn: boolean;
  readonly onToggle: () => void;
}

export interface TouchMoreMenuProps {
  readonly openerRef: (button: HTMLButtonElement | null) => void;
  readonly onDiscard?: () => void;
  readonly onRedo?: () => void;
  readonly onZoomIn: () => void;
  readonly onZoomOut: () => void;
  readonly onFitToView: () => void;
  readonly onOpenLayers: () => void;
  readonly isFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
  readonly gridSnap?: ToggleOption;
  readonly neighborSnap?: ToggleOption;
  readonly onExportPdf?: () => void;
}

interface MenuEntry {
  readonly label: string;
  readonly shortcut?: LayoutShortcutId;
  readonly run: () => void;
  readonly keepsOpen?: boolean;
  readonly changesPlan?: boolean;
}

export default function TouchMoreMenu({
  openerRef,
  onDiscard,
  onRedo,
  onZoomIn,
  onZoomOut,
  onFitToView,
  onOpenLayers,
  isFullscreen,
  onToggleFullscreen,
  gridSnap,
  neighborSnap,
  onExportPdf
}: TouchMoreMenuProps): JSX.Element {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const {
    isOpen,
    style,
    rootRef,
    dropdownRef,
    menuRef,
    close,
    toggle: toggleMenu,
    onTriggerKeyDown
  } = useTopBarMenu(triggerRef, { staysOpenOnLock: true });
  const menuId = useId();

  const item = ({
    label,
    shortcut,
    run,
    keepsOpen = false,
    changesPlan = false
  }: MenuEntry): JSX.Element => {
    const props = {
      role: 'menuitem',
      tabIndex: -1,
      className: 'layout-add-menu__item',
      'aria-keyshortcuts': shortcut && ariaKeyShortcuts(shortcut),
      onClick: () => {
        if (!keepsOpen) close(true);
        run();
      }
    };
    return changesPlan ? (
      <LockableButton {...props}>{label}</LockableButton>
    ) : (
      <button {...props} type="button">
        {label}
      </button>
    );
  };

  const toggle = (
    label: string,
    shortcut: LayoutShortcutId,
    option: ToggleOption
  ): JSX.Element => (
    <LockableButton
      key={label}
      role="menuitemcheckbox"
      aria-checked={option.isOn}
      aria-keyshortcuts={ariaKeyShortcuts(shortcut)}
      tabIndex={-1}
      className="layout-add-menu__item"
      onClick={option.onToggle}
    >
      <span className="touch-more-menu__mark">
        {option.isOn && <Icon name="check" decorative />}
      </span>
      {label}
    </LockableButton>
  );

  return (
    <div ref={rootRef} className="layout-add-menu">
      <button
        ref={openerRef}
        type="button"
        className="touch-plan-bar__button"
        aria-label={t('touchPlan.more.trigger')}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={toggleMenu}
        onKeyDown={onTriggerKeyDown}
      >
        <span aria-hidden="true">⋯</span>
      </button>
      {isOpen && (
        <div
          ref={dropdownRef}
          className="layout-add-menu__dropdown touch-more-menu"
          style={style}
        >
          <div
            id={menuId}
            ref={menuRef}
            role="menu"
            tabIndex={-1}
            aria-label={t('touchPlan.more.label')}
            className="layout-add-menu__list"
            onKeyDown={(event) =>
              handleBedActionsMenuKeyDown(event, menuRef.current, close)
            }
          >
            {onDiscard &&
              item({
                label: t('bed.layout.discard'),
                run: onDiscard,
                changesPlan: true
              })}
            {onRedo &&
              item({
                label: t('location.layout.touch.redo'),
                shortcut: LAYOUT_SHORTCUT_IDS.redo,
                run: onRedo,
                changesPlan: true
              })}
            {item({
              label: t('bed.layout.zoom_in'),
              shortcut: LAYOUT_SHORTCUT_IDS.zoomIn,
              run: onZoomIn,
              keepsOpen: true
            })}
            {item({
              label: t('bed.layout.zoom_out'),
              shortcut: LAYOUT_SHORTCUT_IDS.zoomOut,
              run: onZoomOut,
              keepsOpen: true
            })}
            {item({
              label: t('touchPlan.more.fit'),
              shortcut: LAYOUT_SHORTCUT_IDS.fitToView,
              run: onFitToView
            })}
            {item({
              label: t('bed.layout.layers_button'),
              shortcut: LAYOUT_SHORTCUT_IDS.layers,
              run: onOpenLayers
            })}
            {item({
              label: isFullscreen
                ? t('bed.visualizer.fullscreen_exit')
                : t('bed.visualizer.fullscreen_enter'),
              shortcut: LAYOUT_SHORTCUT_IDS.fullscreen,
              run: onToggleFullscreen
            })}
            {gridSnap &&
              toggle(
                t('bed.layout.grid_snap_label'),
                LAYOUT_SHORTCUT_IDS.gridSnap,
                gridSnap
              )}
            {neighborSnap &&
              toggle(
                t('bed.layout.neighbor_snap_label'),
                LAYOUT_SHORTCUT_IDS.neighborSnap,
                neighborSnap
              )}
            {onExportPdf &&
              item({
                label: t('bed.export.button_label'),
                shortcut: LAYOUT_SHORTCUT_IDS.exportPdf,
                run: onExportPdf
              })}
          </div>
        </div>
      )}
    </div>
  );
}
