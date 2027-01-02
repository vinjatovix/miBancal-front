import { useId, type JSX } from 'react';

import CropGrowthStatusControl from '../../../../components/beds/layout/CropGrowthStatusControl';
import { ariaKeyShortcuts } from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';
import type { TouchAction } from '../hooks/touch/touchSelectionActions';
import type { TouchSelection } from '../hooks/touch/useTouchSelection';

import './touchPlan.css';

export interface TouchSelectionSheetProps {
  readonly selection: TouchSelection;
  readonly onLeave: () => void;
}

interface SheetActionProps {
  readonly action: TouchAction;
  readonly isDisabled: boolean;
  readonly onLeave: () => void;
}

function SheetAction({
  action,
  isDisabled,
  onLeave
}: SheetActionProps): JSX.Element {
  const reasonId = useId();
  const { disabledReason, onSelect, shortcut } = action;
  const isBlocked = disabledReason !== undefined;
  const choose = () => {
    onLeave();
    onSelect?.();
  };
  return (
    <li>
      <LockableButton
        className={`touch-selection-sheet__action${
          action.danger ? ' touch-selection-sheet__action--danger' : ''
        }`}
        disabled={isDisabled}
        aria-disabled={isBlocked || undefined}
        aria-describedby={isBlocked ? reasonId : undefined}
        aria-keyshortcuts={shortcut && ariaKeyShortcuts(shortcut)}
        onClick={isBlocked ? undefined : choose}
      >
        {action.icon}
        {action.label}
      </LockableButton>
      {isBlocked && (
        <p id={reasonId} className="touch-selection-sheet__reason">
          {disabledReason}
        </p>
      )}
    </li>
  );
}

export default function TouchSelectionSheet({
  selection,
  onLeave
}: TouchSelectionSheetProps): JSX.Element {
  const { title, status, actions, isDisabled } = selection;
  return (
    <>
      <h2 className="touch-plan-sheet__title">{title}</h2>
      {status && (
        <CropGrowthStatusControl
          crops={status.crops}
          onChange={status.onChange}
          disabled={isDisabled}
        />
      )}
      <ul className="touch-selection-sheet__actions">
        {actions.more.map((action) => (
          <SheetAction
            key={action.key}
            action={action}
            isDisabled={isDisabled}
            onLeave={onLeave}
          />
        ))}
      </ul>
    </>
  );
}
