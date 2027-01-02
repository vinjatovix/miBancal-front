import { useId, type ReactElement, type RefObject } from 'react';

import { handleBedActionsMenuKeyDown } from '../../../../components/beds/layout/bedActionsMenuKeyboard';
import ShortcutKey from '../../../../components/beds/layout/shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import { useToastActions } from '../../../../shared/toast/useToast';
import { useTopBarMenu } from '../hooks/useTopBarMenu';
import {
  ADD_MENU_GROUPS,
  ADD_OPTION_LABEL_KEYS,
  type AddOption
} from './layoutAddOptions';

import './layoutAddMenu.css';

export interface LayoutAddMenuProps {
  readonly triggerRef: RefObject<HTMLButtonElement | null>;
  readonly blockedReasonKey: I18nKey | null;
  readonly onSelect: (option: AddOption) => void;
  readonly iconOnly?: boolean;
}

export default function LayoutAddMenu({
  triggerRef,
  blockedReasonKey,
  onSelect,
  iconOnly = false
}: LayoutAddMenuProps): ReactElement {
  const triggerLabel = t('bed.layout.add_menu.trigger');
  const toast = useToastActions();
  const {
    isOpen,
    style,
    rootRef,
    dropdownRef,
    menuRef,
    close,
    toggle,
    onTriggerKeyDown
  } = useTopBarMenu(triggerRef);
  const menuId = useId();
  const reasonId = `${menuId}-reason`;

  const handleSelect = (option: AddOption) => {
    close(true);
    if (blockedReasonKey) {
      toast.showToast({ message: t(blockedReasonKey), variant: 'info' });
      return;
    }
    onSelect(option);
  };

  return (
    <div ref={rootRef} className="layout-add-menu">
      <LockableActionButton
        variant="primary"
        size="sm"
        icon="add"
        aria-label={iconOnly ? triggerLabel : undefined}
        aria-haspopup="menu"
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.addElement)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={toggle}
        onKeyDown={onTriggerKeyDown}
      >
        {iconOnly ? null : (
          <>
            {triggerLabel}
            <ShortcutKey id={LAYOUT_SHORTCUT_IDS.addElement} />
          </>
        )}
      </LockableActionButton>

      {isOpen ? (
        <div
          ref={dropdownRef}
          className="layout-add-menu__dropdown"
          style={style}
        >
          {blockedReasonKey && (
            <p id={reasonId} className="layout-add-menu__reason">
              {t(blockedReasonKey)}
            </p>
          )}
          <div
            id={menuId}
            ref={menuRef}
            role="menu"
            tabIndex={-1}
            aria-label={t('bed.layout.add_menu.label')}
            className="layout-add-menu__list"
            onKeyDown={(event) =>
              handleBedActionsMenuKeyDown(event, menuRef.current, close)
            }
          >
            {ADD_MENU_GROUPS.map((group) => {
              const titleId = `${menuId}-${group.id}`;

              return (
                <fieldset
                  key={group.id}
                  aria-labelledby={titleId}
                  className="layout-add-menu__group"
                >
                  <legend id={titleId} className="layout-add-menu__group-title">
                    {t(group.labelKey)}
                  </legend>
                  {group.options.map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      aria-disabled={blockedReasonKey ? true : undefined}
                      aria-describedby={blockedReasonKey ? reasonId : undefined}
                      className="layout-add-menu__item"
                      onClick={() => handleSelect(option)}
                    >
                      {t(ADD_OPTION_LABEL_KEYS[option])}
                    </button>
                  ))}
                </fieldset>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
