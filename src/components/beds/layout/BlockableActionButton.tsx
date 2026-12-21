import { useId, type JSX, type ReactNode, type Ref } from 'react';

import Icon from '../../../shared/components/Icon/Icon';
import type { IconName } from '../../../shared/components/Icon/iconPaths';

export interface BlockableActionButtonProps {
  readonly icon: IconName;
  readonly label: string;
  readonly blockedReason?: string;
  readonly disabled: boolean;
  readonly onClick: () => void;
  readonly buttonRef?: Ref<HTMLButtonElement>;
  readonly children?: ReactNode;
}

export default function BlockableActionButton({
  icon,
  label,
  blockedReason,
  disabled,
  onClick,
  buttonRef,
  children
}: BlockableActionButtonProps): JSX.Element {
  const descriptionId = useId();
  const isBlocked = blockedReason !== undefined;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="layout-selection-action-bar__button"
        disabled={disabled}
        aria-disabled={isBlocked || undefined}
        aria-describedby={isBlocked ? descriptionId : undefined}
        title={blockedReason}
        onClick={isBlocked ? undefined : onClick}
      >
        <Icon name={icon} decorative />
        <span>{label}</span>
        {children}
      </button>
      {isBlocked && (
        <span id={descriptionId} className="sr-only">
          {blockedReason}
        </span>
      )}
    </>
  );
}
