import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type JSX,
  type PointerEvent,
  type ReactNode
} from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import '../../../../i18n/messages/touchPlan';
import '../../../../i18n/messages/transplant';
import { focusableElements } from '../../../../shared/hooks/focusableElements';
import { useEscapeLayer } from '../../../../shared/hooks/useEscapeLayer';
import { isModalDialogOpen } from '../../../../shared/utils/modalDialog';
import {
  CONTEXT_PANEL_VARIANTS,
  type ContextPanelVariant
} from './contextPanelVariants';

export interface LayoutContextPanelProps {
  readonly open: boolean;
  readonly variant: ContextPanelVariant;
  readonly onRequestClose?: () => void;
  readonly isMobileSheet?: boolean;
  readonly closesOnEscape?: boolean;
  readonly children?: ReactNode;
}

function trapTabWithin(container: HTMLElement, event: KeyboardEvent): void {
  const focusables = focusableElements(container);
  const first = focusables.at(0);
  const last = focusables.at(-1);
  if (!first || !last) return;

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function getVariantTitle(variant: ContextPanelVariant): string {
  if (variant === CONTEXT_PANEL_VARIANTS.palette)
    return t('bed.placement.palette_title');
  if (variant === CONTEXT_PANEL_VARIANTS.cropDetails)
    return t('cropDetails.title');
  if (variant === CONTEXT_PANEL_VARIANTS.unplacedCrops)
    return t('transplant.unplaced.title');
  if (variant === CONTEXT_PANEL_VARIANTS.layers)
    return t('bed.layout.layers_popover_title');
  if (variant === CONTEXT_PANEL_VARIANTS.help) return t('touchPlan.help.title');
  if (variant === CONTEXT_PANEL_VARIANTS.newCrop)
    return t('touchPlan.sowing.sheet');
  if (variant === CONTEXT_PANEL_VARIANTS.selectionActions)
    return t('bed.layout.floating_actions_label');
  if (variant === CONTEXT_PANEL_VARIANTS.tray)
    return t('bed.layout.tray_title');
  if (variant === CONTEXT_PANEL_VARIANTS.properties)
    return t('bed.layout.properties_title');
  return t('bed.layout.designer_mode_group');
}

function getDockedTitle(variant: ContextPanelVariant): string {
  return variant === CONTEXT_PANEL_VARIANTS.palette
    ? t('bed.placement.column_label')
    : getVariantTitle(variant);
}

export default function LayoutContextPanel({
  open,
  variant,
  onRequestClose,
  isMobileSheet = false,
  closesOnEscape = true,
  children
}: LayoutContextPanelProps): JSX.Element | null {
  const sheetRef = useRef<HTMLDialogElement>(null);
  const isBehindDialogRef = useRef(false);
  const dragStartRef = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = useCallback(
    (event: PointerEvent<HTMLDivElement>): void => {
      dragStartRef.current = event.clientY;
      setIsDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    []
  );

  const handleDragMove = useCallback(
    (event: PointerEvent<HTMLDivElement>): void => {
      if (dragStartRef.current === null) return;
      const delta = event.clientY - dragStartRef.current;
      setDragOffset(Math.max(delta, 0));
    },
    []
  );

  const handleDragEnd = useCallback(
    (event: PointerEvent<HTMLDivElement>): void => {
      const start = dragStartRef.current;
      if (start === null) return;
      const delta = event.clientY - start;
      dragStartRef.current = null;
      setIsDragging(false);
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      setDragOffset(0);
      if (delta > 96) onRequestClose?.();
    },
    [onRequestClose]
  );

  useEffect(() => {
    if (!open) return;

    const handleCapture = (): void => {
      isBehindDialogRef.current = isModalDialogOpen(sheetRef.current);
    };
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (isMobileSheet && closesOnEscape && event.key === 'Escape') {
        if (isBehindDialogRef.current) return;
        event.stopPropagation();
        onRequestClose?.();
        return;
      }
      if (event.key === 'Tab' && sheetRef.current) {
        trapTabWithin(sheetRef.current, event);
      }
    };

    window.addEventListener('keydown', handleCapture, { capture: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleCapture, { capture: true });
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, isMobileSheet, closesOnEscape, onRequestClose]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (sheet && !sheet.contains(document.activeElement)) sheet.focus();
  }, [open, isMobileSheet]);

  useEscapeLayer(open && !isMobileSheet, () => {
    if (!closesOnEscape || isModalDialogOpen()) return false;
    onRequestClose?.();
    return true;
  });

  if (!open || variant === CONTEXT_PANEL_VARIANTS.none) {
    return null;
  }

  const title = getVariantTitle(variant);

  if (isMobileSheet) {
    return (
      <div className="layout-context-panel__backdrop">
        <button
          type="button"
          className="layout-context-panel__backdrop-button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => onRequestClose?.()}
        />
        <dialog
          ref={sheetRef}
          open
          tabIndex={-1}
          className={`layout-context-panel layout-context-panel--sheet ${
            isDragging ? 'layout-context-panel--dragging' : ''
          }`}
          aria-modal="true"
          aria-label={title}
          style={
            dragOffset > 0
              ? { transform: `translateY(${dragOffset}px)` }
              : undefined
          }
        >
          <div
            className="layout-context-panel__drag-zone"
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
          >
            <div className="layout-context-panel__handle" aria-hidden="true" />
          </div>
          <div className="layout-context-panel__content">{children}</div>
        </dialog>
      </div>
    );
  }

  return (
    <section
      className="layout-context-panel layout-context-panel--docked"
      aria-label={getDockedTitle(variant)}
    >
      <div className="layout-context-panel__content">{children}</div>
    </section>
  );
}
