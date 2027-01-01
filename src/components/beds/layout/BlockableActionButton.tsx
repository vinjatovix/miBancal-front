import { useId, type JSX, type Ref } from 'react';

import Icon from '../../../shared/components/Icon/Icon';
import type { IconName } from '../../../shared/components/Icon/iconPaths';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import ShortcutKey from './shortcuts/ShortcutKey';
import { ariaKeyShortcuts } from './shortcuts/shortcutMatching';
import type { LayoutShortcutId } from './shortcuts/shortcutVocabulary';

export interface BlockableActionButtonProps {
  readonly icon: IconName;
  readonly label: string;
  readonly blockedReason?: string;
  readonly disabled: boolean;
  readonly onClick: () => void;
  readonly buttonRef?: Ref<HTMLButtonElement>;
  readonly shortcut?: LayoutShortcutId;
}

export default function BlockableActionButton({
  icon,
  label,
  blockedReason,
  disabled,
  onClick,
  buttonRef,
  shortcut
}: BlockableActionButtonProps): JSX.Element {
  const descriptionId = useId();
  const isBlocked = blockedReason !== undefined;
  return (
    <>
      <LockableButton
        ref={buttonRef}
        className="layout-selection-action-bar__button"
        disabled={disabled}
        aria-disabled={isBlocked || undefined}
        aria-describedby={isBlocked ? descriptionId : undefined}
        aria-keyshortcuts={shortcut && ariaKeyShortcuts(shortcut)}
        title={blockedReason}
        onClick={isBlocked ? undefined : onClick}
      >
        <Icon name={icon} decorative />
        <span>{label}</span>
        {shortcut && <ShortcutKey id={shortcut} />}
      </LockableButton>
      {isBlocked && (
        <span id={descriptionId} className="sr-only">
          {blockedReason}
        </span>
      )}
    </>
  );
}
