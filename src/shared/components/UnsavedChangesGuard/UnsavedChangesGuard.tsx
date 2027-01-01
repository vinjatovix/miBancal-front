import { useContext, useEffect, type ReactNode } from 'react';
import {
  UNSAFE_DataRouterContext,
  useBlocker,
  type Location
} from 'react-router-dom';

import { AuthContext } from '../../auth/authContextDef';
import { CancelConfirmModal } from '../Modal/CancelConfirmModal';

export interface NavigationTransition {
  readonly currentLocation: Pick<Location, 'pathname' | 'search'>;
  readonly nextLocation: Pick<Location, 'pathname' | 'search'>;
}

export interface BlockedNavigation {
  readonly proceed: () => void;
  readonly reset: () => void;
}

interface Props {
  readonly when: boolean;
  readonly prompt: string;
  readonly onConfirm?: () => void;
  readonly shouldBlock?: (transition: NavigationTransition) => boolean;
  readonly renderPrompt?: (navigation: BlockedNavigation) => ReactNode;
  readonly onAskingChange?: (isAsking: boolean) => void;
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

function NavigationBlocker({
  when,
  prompt,
  onConfirm,
  shouldBlock,
  renderPrompt,
  onAskingChange
}: Props) {
  const blocker = useBlocker(
    shouldBlock
      ? (transition: NavigationTransition) => when && shouldBlock(transition)
      : when
  );
  const isAsking = blocker.state !== 'unblocked';

  useEffect(() => {
    onAskingChange?.(isAsking);
  }, [isAsking, onAskingChange]);

  if (renderPrompt && blocker.state === 'blocked')
    return <>{renderPrompt(blocker)}</>;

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
  shouldBlock,
  renderPrompt,
  onAskingChange
}: Props) {
  const hasDataRouter = useContext(UNSAFE_DataRouterContext) !== null;
  const isLoggingOut = useContext(AuthContext)?.isLoggingOut ?? false;
  const isGuarding = when && !isLoggingOut;
  useBeforeUnloadGuard(isGuarding);

  return hasDataRouter ? (
    <NavigationBlocker
      when={isGuarding}
      prompt={prompt}
      onConfirm={onConfirm}
      shouldBlock={shouldBlock}
      renderPrompt={renderPrompt}
      onAskingChange={onAskingChange}
    />
  ) : null;
}
