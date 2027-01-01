import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent
} from 'react';

import LockableActionButton from '../../../shared/components/LockableButton/LockableActionButton';
import { useEscapeLayer } from '../../../shared/hooks/useEscapeLayer';
import type { BedAction } from './bedActionItems';
import BedActionsMenuItem from './BedActionsMenuItem';
import {
  focusFirstMenuItem,
  handleBedActionsMenuKeyDown
} from './bedActionsMenuKeyboard';
import { useCloseOnLock } from './hooks/useCloseOnLock';
import { useCloseOnOutsidePress } from './hooks/useCloseOnOutsidePress';

import './bedActionsMenu.css';

export interface TrayItemActionsMenuProps {
  readonly triggerLabel: string;
  readonly actions: readonly BedAction[];
}

export default function TrayItemActionsMenu({
  triggerLabel,
  actions
}: TrayItemActionsMenuProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setIsOpen(false), []);
  useCloseOnOutsidePress(rootRef, isOpen, closeMenu);

  useEffect(() => {
    if (isOpen) focusFirstMenuItem(menuRef.current);
  }, [isOpen]);

  const close = (returnFocus: boolean): void => {
    setIsOpen(false);
    if (returnFocus) {
      rootRef.current
        ?.querySelector<HTMLButtonElement>('.tray-item-actions__trigger')
        ?.focus();
    }
  };

  useCloseOnLock(menuRef, isOpen, close);

  useEscapeLayer(isOpen, () => {
    close(true);
    return true;
  });

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    setIsOpen(true);
  };

  return (
    <div className="tray-item-actions" ref={rootRef}>
      <LockableActionButton
        icon="more_vert"
        variant="neutral"
        size="sm"
        className="tray-item-actions__trigger"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={handleTriggerKeyDown}
      />
      {isOpen && (
        <div
          id={menuId}
          ref={menuRef}
          role="menu"
          tabIndex={-1}
          aria-label={triggerLabel}
          className="bed-actions-menu__list tray-item-actions__list"
          onKeyDown={(event) =>
            handleBedActionsMenuKeyDown(event, menuRef.current, close)
          }
        >
          {actions.map((action) => (
            <BedActionsMenuItem
              key={action.key}
              action={action}
              disabled={false}
              onRun={(run) => {
                close(true);
                run();
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
