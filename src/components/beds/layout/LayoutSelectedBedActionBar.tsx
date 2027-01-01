import { useId, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import Icon from '../../../shared/components/Icon/Icon';
import LockableButton from '../../../shared/components/LockableButton/LockableButton';
import type { BedAction } from './bedActionItems';
import { ariaKeyShortcuts } from './shortcuts/shortcutMatching';
import { ITEM_KINDS, type ItemKind } from './utils/layoutTypes';

import './layoutSelectedBedActionBar.css';

export interface LayoutSelectedBedActionBarProps {
  readonly itemName: string;
  readonly actions: readonly BedAction[];
  readonly onDeselect: () => void;
  readonly disabled?: boolean;
  readonly kind?: Exclude<ItemKind, typeof ITEM_KINDS.none>;
}

const BUTTON = 'layout-selected-bed-action-bar__button';

function ActionButton({
  action,
  disabled
}: Readonly<{ action: BedAction; disabled: boolean }>): JSX.Element {
  const reasonId = useId();
  return (
    <>
      <LockableButton
        className={action.danger ? `${BUTTON} ${BUTTON}--danger` : BUTTON}
        disabled={disabled || action.disabledReason !== undefined}
        onClick={action.onSelect}
        aria-label={action.label}
        aria-describedby={action.disabledReason ? reasonId : undefined}
        aria-keyshortcuts={action.shortcut && ariaKeyShortcuts(action.shortcut)}
        title={action.disabledReason ?? action.label}
      >
        {action.icon}
      </LockableButton>
      {action.disabledReason && (
        <span id={reasonId} hidden>
          {action.disabledReason}
        </span>
      )}
    </>
  );
}

export default function LayoutSelectedBedActionBar({
  itemName,
  actions,
  onDeselect,
  disabled = false,
  kind = ITEM_KINDS.bed
}: LayoutSelectedBedActionBarProps): JSX.Element {
  const deselectLabel = t(
    kind === ITEM_KINDS.greenhouse
      ? 'bed.layout.greenhouse.deselect'
      : 'bed.layout.deselect_bed'
  );
  return (
    <div
      className="layout-selected-bed-action-bar"
      role="toolbar"
      aria-label={t('bed.layout.floating_actions_label')}
    >
      <span className="layout-selected-bed-action-bar__name" title={itemName}>
        {itemName}
      </span>

      <div className="layout-selected-bed-action-bar__actions">
        {actions.map((action) => (
          <ActionButton key={action.key} action={action} disabled={disabled} />
        ))}

        <LockableButton
          className={BUTTON}
          disabled={disabled}
          onClick={onDeselect}
          aria-label={deselectLabel}
          title={deselectLabel}
        >
          <Icon name="close" decorative />
        </LockableButton>
      </div>
    </div>
  );
}
