import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent,
  type RefObject
} from 'react';

import { t } from '../../../i18n/core/t';
import Button from '../../../shared/components/Button/Button';
import {
  focusFirstMenuItem,
  handleBedActionsMenuKeyDown
} from './bedActionsMenuKeyboard';
import type { BedAction } from './bedActionItems';
import BedActionsMenuItem from './BedActionsMenuItem';
import type { BoundingBox } from './utils/layoutGeometry';
import {
  placeBedActionsMenu,
  placeBedActionsTrigger
} from './utils/bedActionsPlacement';

import './bedActionsMenu.css';

interface Size {
  readonly width: number;
  readonly height: number;
}

export interface BedActionsMenuProps {
  readonly itemName: string;
  readonly actions: readonly BedAction[];
  readonly triggerLabel?: string;
  readonly bedBox: BoundingBox;
  readonly container: Size;
  readonly disabled?: boolean;
}

function useMenuSize(
  menuRef: RefObject<HTMLDivElement | null>,
  isOpen: boolean
): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!isOpen || !menu) return;
    const width = menu.offsetWidth;
    const height = menu.scrollHeight;
    setSize((prev) =>
      prev.width === width && prev.height === height ? prev : { width, height }
    );
  }, [isOpen, menuRef]);
  return size;
}

function useCloseOnOutsidePress(
  rootRef: RefObject<HTMLDivElement | null>,
  isOpen: boolean,
  close: () => void
): void {
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        close();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, close, rootRef]);
}

export default function BedActionsMenu({
  itemName,
  actions,
  triggerLabel,
  bedBox,
  container,
  disabled = false
}: BedActionsMenuProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuSize = useMenuSize(menuRef, isOpen);
  const closeMenu = useCallback(() => setIsOpen(false), []);
  useCloseOnOutsidePress(rootRef, isOpen, closeMenu);

  useEffect(() => {
    if (isOpen) focusFirstMenuItem(menuRef.current);
  }, [isOpen]);

  const trigger = placeBedActionsTrigger(bedBox, container);
  const menuPosition = placeBedActionsMenu(trigger, menuSize, container);

  const close = (returnFocus: boolean): void => {
    setIsOpen(false);
    if (returnFocus) {
      rootRef.current
        ?.querySelector<HTMLButtonElement>('.bed-actions-menu__trigger')
        ?.focus();
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault();
    setIsOpen(true);
  };

  return (
    <div className="bed-actions-menu" ref={rootRef}>
      <Button
        icon="more_vert"
        variant="secondary"
        size="sm"
        className="bed-actions-menu__trigger"
        style={{ left: `${trigger.x}px`, top: `${trigger.y}px` }}
        aria-label={
          triggerLabel ??
          t('bed.layout.actions_menu_trigger', { name: itemName })
        }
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
          aria-label={t('bed.layout.floating_actions_label')}
          className="bed-actions-menu__list"
          style={{
            left: `${menuPosition.x}px`,
            top: `${menuPosition.y}px`,
            maxHeight: `${menuPosition.maxHeight}px`
          }}
          onKeyDown={(event) =>
            handleBedActionsMenuKeyDown(event, menuRef.current, close)
          }
        >
          {actions.map((action) => (
            <BedActionsMenuItem
              key={action.key}
              action={action}
              disabled={disabled}
              onRun={(run) => {
                setIsOpen(false);
                run();
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
