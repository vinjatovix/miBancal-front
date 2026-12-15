import { useContext, useEffect } from 'react';
import {
  UNSAFE_DataRouterContext,
  useBlocker,
  type Location
} from 'react-router-dom';

import { CancelConfirmModal } from '../Modal/CancelConfirmModal';

export interface NavigationTransition {
  readonly currentLocation: Pick<Location, 'pathname' | 'search'>;
  readonly nextLocation: Pick<Location, 'pathname' | 'search'>;
}

interface Props {
  readonly when: boolean;
  readonly prompt: string;
  readonly onConfirm?: () => void;
  readonly shouldBlock?: (transition: NavigationTransition) => boolean;
}

function useBeforeUnloadGuard(when: boolean): void {
  useEffect(() => {
    if (!when) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [when]);
}

function NavigationBlocker({ when, prompt, onConfirm, shouldBlock }: Props) {
  const blocker = useBlocker(
    shouldBlock
      ? (transition: NavigationTransition) => when && shouldBlock(transition)
      : when
  );

  return (
    <CancelConfirmModal
      isOpen={blocker.state === 'blocked'}
      prompt={prompt}
      onConfirm={() => {
        onConfirm?.();
        blocker.proceed?.();
      }}
      onCancel={() => blocker.reset?.()}
    />
  );
}

export function UnsavedChangesGuard({
  when,
  prompt,
  onConfirm,
  shouldBlock
}: Props) {
  const hasDataRouter = useContext(UNSAFE_DataRouterContext) !== null;
  useBeforeUnloadGuard(when);

  return hasDataRouter ? (
    <NavigationBlocker
      when={when}
      prompt={prompt}
      onConfirm={onConfirm}
      shouldBlock={shouldBlock}
    />
  ) : null;
}
