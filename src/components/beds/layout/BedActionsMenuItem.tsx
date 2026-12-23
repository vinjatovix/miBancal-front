import { useId, type JSX } from 'react';

import type { BedAction } from './bedActionItems';
import { ariaKeyShortcuts, shortcutLabel } from './shortcuts/shortcutMatching';

export interface BedActionsMenuItemProps {
  readonly action: BedAction;
  readonly disabled: boolean;
  readonly onRun: (run: () => void) => void;
}

export default function BedActionsMenuItem({
  action,
  disabled,
  onRun
}: BedActionsMenuItemProps): JSX.Element {
  const reasonId = useId();
  const isDisabled = disabled || action.disabledReason !== undefined;
  const className = action.danger
    ? 'bed-actions-menu__item bed-actions-menu__item--danger'
    : 'bed-actions-menu__item';

  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className={className}
      aria-disabled={isDisabled || undefined}
      aria-describedby={action.disabledReason ? reasonId : undefined}
      aria-keyshortcuts={action.shortcut && ariaKeyShortcuts(action.shortcut)}
      onClick={() => {
        if (!isDisabled && action.onSelect) onRun(action.onSelect);
      }}
    >
      <span className="bed-actions-menu__icon">{action.icon}</span>
      <span className="bed-actions-menu__text">
        <span>{action.label}</span>
        {action.disabledReason && (
          <span
            id={reasonId}
            className="bed-actions-menu__reason"
            aria-hidden="true"
          >
            {action.disabledReason}
          </span>
        )}
      </span>
      {action.shortcut && (
        <kbd className="bed-actions-menu__kbd" aria-hidden="true">
          {shortcutLabel(action.shortcut)}
        </kbd>
      )}
    </button>
  );
}
