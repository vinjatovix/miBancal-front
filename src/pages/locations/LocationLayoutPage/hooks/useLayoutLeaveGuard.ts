import { useCallback, useState } from 'react';

import type { NavigationTransition } from '../../../../shared/components/UnsavedChangesGuard/UnsavedChangesGuard';
import { SAVE_PHASES, type SavePhase } from './interaction/savePhases';
import { isLocationViewChange } from './locationTabNavigation';

export const LEAVE_PROMPTS = {
  saving: 'saving',
  unapplied: 'unapplied',
  pending: 'pending'
} as const;

export type LeavePrompt = (typeof LEAVE_PROMPTS)[keyof typeof LEAVE_PROMPTS];

interface UseLayoutLeaveGuardParams {
  readonly phase: SavePhase;
  readonly hasUnapplied: boolean;
  readonly hasPlanChanges: boolean;
  readonly hasChangesOfMode: boolean;
}

export interface LayoutLeaveGuard {
  readonly when: boolean;
  readonly isSaving: boolean;
  readonly isNothingLeft: boolean;
  readonly prompt: LeavePrompt;
  readonly shouldBlock: (transition: NavigationTransition) => boolean;
  readonly isAsking: boolean;
  readonly onAskingChange: (isAsking: boolean) => void;
}

const CONFIRMED_PHASES: ReadonlySet<SavePhase> = new Set([
  SAVE_PHASES.savedReloading,
  SAVE_PHASES.savedAwaitingReload
]);

function isPageChange({
  currentLocation,
  nextLocation
}: NavigationTransition): boolean {
  return currentLocation.pathname !== nextLocation.pathname;
}

function promptFor(
  isSaving: boolean,
  hasUnapplied: boolean,
  isNothingLeft: boolean,
  asked: LeavePrompt | null
): LeavePrompt {
  if (isSaving) return LEAVE_PROMPTS.saving;
  if (isNothingLeft) return asked ?? LEAVE_PROMPTS.unapplied;
  return hasUnapplied ? LEAVE_PROMPTS.unapplied : LEAVE_PROMPTS.pending;
}

export function useLayoutLeaveGuard({
  phase,
  hasChangesOfMode,
  hasUnapplied,
  hasPlanChanges
}: UseLayoutLeaveGuardParams): LayoutLeaveGuard {
  const [asked, setAsked] = useState<LeavePrompt | null>(null);
  const isSaving = phase === SAVE_PHASES.saving;
  const isConfirmed = CONFIRMED_PHASES.has(phase);
  const isNothingLeft = isConfirmed || !(hasUnapplied || hasPlanChanges);

  const prompt = promptFor(isSaving, hasUnapplied, isNothingLeft, asked);
  if (asked !== null && asked !== prompt) setAsked(prompt);

  const onAskingChange = useCallback((isNowAsking: boolean) => {
    setAsked(isNowAsking ? LEAVE_PROMPTS.pending : null);
  }, []);

  return {
    when: isSaving || (hasChangesOfMode && !isConfirmed),
    isSaving,
    isNothingLeft,
    prompt,
    shouldBlock: isSaving ? isPageChange : isLocationViewChange,
    isAsking: asked !== null,
    onAskingChange
  };
}
