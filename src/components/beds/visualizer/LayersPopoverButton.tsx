import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type JSX,
  type MouseEvent,
  type RefObject
} from 'react';

import LayoutGlyph from '../layout/LayoutGlyph';
import ShortcutKey from '../layout/shortcuts/ShortcutKey';
import {
  ariaKeyShortcuts,
  matchesShortcut
} from '../layout/shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from '../layout/shortcuts/shortcutVocabulary';
import { t } from '../../../i18n/core/t';
import { useEscapeLayer } from '../../../shared/hooks/useEscapeLayer';
import { isEditableElement } from '../../../shared/utils/isEditableElement';
import { isModalDialogOpen } from '../../../shared/utils/modalDialog';
import LayersSwitches, { type LayersSwitchesProps } from './LayersSwitches';

import './layersPopoverButton.css';

export interface LayersPopoverButtonProps extends LayersSwitchesProps {
  readonly isMobile?: boolean;
  readonly disabled?: boolean;
  readonly triggerRef?: RefObject<HTMLButtonElement | null>;
}

export default function LayersPopoverButton({
  isMobile = false,
  disabled = false,
  triggerRef: sharedTriggerRef,
  ...switches
}: LayersPopoverButtonProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDialogElement>(null);
  const isOpenedByKeyboardRef = useRef(false);
  const ownTriggerRef = useRef<HTMLButtonElement>(null);
  const triggerRef = sharedTriggerRef ?? ownTriggerRef;

  const closeFromKeyboard = useCallback((): boolean => {
    if (isModalDialogOpen(containerRef.current)) return false;
    setIsOpen(false);
    triggerRef.current?.focus();
    return true;
  }, [triggerRef]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent): void => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isOpenedByKeyboardRef.current) return;
    popoverRef.current?.querySelector<HTMLElement>('[role="switch"]')?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || isEditableElement(event.target)) return;
      if (!matchesShortcut(event, LAYOUT_SHORTCUT_IDS.layers)) return;
      if (closeFromKeyboard()) event.preventDefault();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeFromKeyboard]);

  useEscapeLayer(isOpen, closeFromKeyboard);

  const toggle = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    isOpenedByKeyboardRef.current = event.detail === 0;
    setIsOpen((prev) => !prev);
  }, []);

  return (
    <div ref={containerRef} className="layers-popover-button">
      <button
        ref={triggerRef}
        type="button"
        className="layers-popover-button__trigger"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={isMobile ? t('bed.layout.layers_button') : undefined}
        aria-keyshortcuts={ariaKeyShortcuts(LAYOUT_SHORTCUT_IDS.layers)}
        disabled={disabled}
        onClick={toggle}
      >
        <LayoutGlyph name="layers" />
        {!isMobile && <span>{t('bed.layout.layers_button')}</span>}
        <ShortcutKey id={LAYOUT_SHORTCUT_IDS.layers} />
      </button>

      {isOpen && (
        <dialog
          ref={popoverRef}
          className="layers-popover-button__popover"
          open
          aria-modal="true"
          aria-label={t('bed.layout.layers_popover_title')}
        >
          <div className="layers-popover-button__header">
            <span>{t('bed.layout.layers_popover_title')}</span>
          </div>

          <LayersSwitches {...switches} />
        </dialog>
      )}
    </div>
  );
}
