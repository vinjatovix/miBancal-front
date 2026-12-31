import { useCallback, useEffect, useRef, useState } from 'react';

import { focusReminderCard } from '../utils/reminderFocus';
import type { ReminderSelectionTarget } from '../utils/reminderFormValues';
import type { ReminderView } from '../utils/reminderView';

export const REMINDER_DIALOG_KINDS = {
  create: 'create',
  selection: 'selection',
  edit: 'edit'
} as const;

export type ReminderDialogKind =
  (typeof REMINDER_DIALOG_KINDS)[keyof typeof REMINDER_DIALOG_KINDS];

export type ReminderDialogState =
  | { readonly kind: typeof REMINDER_DIALOG_KINDS.create }
  | {
      readonly kind: typeof REMINDER_DIALOG_KINDS.selection;
      readonly selection: ReminderSelectionTarget;
    }
  | {
      readonly kind: typeof REMINDER_DIALOG_KINDS.edit;
      readonly view: ReminderView;
    };

interface FocusTarget {
  readonly opener: HTMLElement | null;
  readonly reminderId?: string;
}

export interface ReminderDialogControls {
  readonly dialog: ReminderDialogState | null;
  readonly open: (dialog: ReminderDialogState, opener?: HTMLElement) => void;
  readonly close: (reminderId?: string) => void;
}

function activeElement(): HTMLElement | null {
  const { activeElement: element } = document;
  return element instanceof HTMLElement ? element : null;
}

export function useReminderDialog(
  fallbackFocusId: string
): ReminderDialogControls {
  const [dialog, setDialog] = useState<ReminderDialogState | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const focusTargetRef = useRef<FocusTarget | null>(null);

  const open = useCallback(
    (next: ReminderDialogState, opener?: HTMLElement) => {
      openerRef.current = opener ?? activeElement();
      setDialog(next);
    },
    []
  );

  const close = useCallback((reminderId?: string) => {
    focusTargetRef.current = { opener: openerRef.current, reminderId };
    setDialog(null);
  }, []);

  useEffect(() => {
    const target = focusTargetRef.current;
    if (dialog !== null || !target) return;
    focusTargetRef.current = null;
    if (target.opener?.isConnected) {
      target.opener.focus();
      return;
    }
    if (target.reminderId && focusReminderCard(target.reminderId)) return;
    document.getElementById(fallbackFocusId)?.focus();
  }, [dialog, fallbackFocusId]);

  return { dialog, open, close };
}
