import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
  type RefObject
} from 'react';

import {
  focusFirstMenuItem,
  handleBedActionsMenuKeyDown
} from '../../../../components/beds/layout/bedActionsMenuKeyboard';
import { useCloseOnLock } from '../../../../components/beds/layout/hooks/useCloseOnLock';
import { useCloseOnOutsidePress } from '../../../../components/beds/layout/hooks/useCloseOnOutsidePress';
import ShortcutKey from '../../../../components/beds/layout/shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import { useEscapeLayer } from '../../../../shared/hooks/useEscapeLayer';
import { useToastActions } from '../../../../shared/toast/useToast';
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

interface AddMenuPositionStyle extends CSSProperties {
  readonly '--add-menu-top'?: string;
  readonly '--add-menu-right'?: string;
}

const MENU_GAP_PX = 4;
const MIN_VIEWPORT_MARGIN_PX = 8;

function rightInsideViewport(triggerRight: number, menuWidth: number): number {
  const alignedWithTrigger = window.innerWidth - triggerRight;
  const largestRight = window.innerWidth - menuWidth - MIN_VIEWPORT_MARGIN_PX;
  return Math.max(
    MIN_VIEWPORT_MARGIN_PX,
    Math.min(alignedWithTrigger, largestRight)
  );
}

export default function LayoutAddMenu({
  triggerRef,
  blockedReasonKey,
  onSelect,
  iconOnly = false
}: LayoutAddMenuProps): ReactElement {
  const triggerLabel = t('bed.layout.add_menu.trigger');
  const [isOpen, setIsOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<AddMenuPositionStyle>({});
  const toast = useToastActions();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();
  const reasonId = `${menuId}-reason`;

  const close = useCallback(
    (returnFocus: boolean) => {
      setIsOpen(false);
      if (returnFocus) {
        triggerRef.current?.focus();
      }
    },
    [triggerRef]
  );

  const closeOnOutsidePress = useCallback(() => close(false), [close]);
  useCloseOnOutsidePress(rootRef, isOpen, closeOnOutsidePress);

  useCloseOnLock(menuRef, isOpen, close);

  useEscapeLayer(isOpen, () => {
    close(true);
    return true;
  });

  useLayoutEffect(() => {
    triggerRef.current =
      rootRef.current?.querySelector<HTMLButtonElement>('button') ?? null;
    return () => {
      triggerRef.current = null;
    };
  }, [triggerRef]);

  useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current || !dropdownRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setMenuStyle({
      '--add-menu-top': `${rect.bottom + MENU_GAP_PX}px`,
      '--add-menu-right': `${rightInsideViewport(rect.right, dropdownRef.current.offsetWidth)}px`
    });
  }, [isOpen, triggerRef]);

  useEffect(() => {
    if (isOpen) focusFirstMenuItem(menuRef.current);
  }, [isOpen]);

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    setIsOpen(true);
  };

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
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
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
          style={menuStyle}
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
