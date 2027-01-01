import type { Ref } from 'react';

import type { BedAction } from '../../../../../components/beds/layout/bedActionItems';
import { LAYOUT_SHORTCUT_IDS } from '../../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import { t } from '../../../../../i18n/core/t';
import '../../../../../i18n/messages/touchPlan';
import '../../../../../i18n/messages/transplant';
import Icon from '../../../../../shared/components/Icon/Icon';
import { duplicateBlockReason } from '../cropDetails/duplicateBlockReason';
import { reminderBlockReason } from '../reminderBlockReason';
import { transplantBlockReason } from '../transplantBlockReason';
import type { LayoutTransplant } from '../useLayoutTransplant';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import type { LayoutSelectionReminder } from '../useLayoutSelectionReminder';

export interface TouchAction extends BedAction {
  readonly shortLabel?: string;
  readonly isMain?: boolean;
  readonly buttonRef?: Ref<HTMLButtonElement>;
}

export interface SplitTouchActions {
  readonly main: readonly TouchAction[];
  readonly more: readonly TouchAction[];
}

const MOST_ACTIONS_IN_BAR = 3;

export function splitTouchActions(
  actions: readonly TouchAction[],
  hasExtraContent: boolean
): SplitTouchActions {
  const fitsInBar =
    !hasExtraContent &&
    actions.length <= MOST_ACTIONS_IN_BAR &&
    actions.every(({ disabledReason }) => disabledReason === undefined);
  if (fitsInBar) return { main: actions, more: [] };
  const isInBar = ({ isMain, disabledReason }: TouchAction) =>
    isMain === true && disabledReason === undefined;
  return {
    main: actions.filter(isInBar),
    more: actions.filter((action) => !isInBar(action))
  };
}

export function touchItemActions(
  actions: readonly BedAction[]
): readonly TouchAction[] {
  const shortLabels: Readonly<Record<string, string>> = {
    rotate: t('touchPlan.selection.rotate'),
    edit: t('touchPlan.selection.edit')
  };
  return actions.map((action) =>
    action.key in shortLabels
      ? { ...action, isMain: true, shortLabel: shortLabels[action.key] }
      : action
  );
}

export interface TouchCropActionSources {
  readonly placement: Pick<
    ReturnType<typeof useLayoutPlantPlacement>,
    | 'cropDetails'
    | 'deleteSelectedCrops'
    | 'duplicateSelectedCrops'
    | 'retirement'
  >;
  readonly selectionReminder: Pick<LayoutSelectionReminder, 'plan' | 'open'>;
  readonly transplant: Pick<
    LayoutTransplant,
    'block' | 'open' | 'transplantButtonRef'
  >;
}

export function touchCropActions({
  placement,
  selectionReminder,
  transplant
}: TouchCropActionSources): readonly TouchAction[] {
  const { retirement } = placement;
  const actions: readonly TouchAction[] = [
    {
      key: 'transplant',
      label: t('transplant.action.label'),
      icon: <Icon name="potted_plant" decorative />,
      isMain: true,
      onSelect: transplant.open,
      shortcut: LAYOUT_SHORTCUT_IDS.transplantCrops,
      disabledReason: transplantBlockReason(transplant.block),
      buttonRef: transplant.transplantButtonRef
    },
    {
      key: 'retire',
      label: t('bed.layout.retire_selection'),
      shortLabel: t('touchPlan.selection.retire'),
      icon: <Icon name="sheaf_of_rice" decorative />,
      isMain: true,
      onSelect: retirement.canRetire ? retirement.open : undefined,
      shortcut: LAYOUT_SHORTCUT_IDS.retireCrops
    },
    {
      key: 'reminder',
      label: t('bed.layout.create_reminder'),
      icon: <Icon name="calendar_today" decorative />,
      onSelect: selectionReminder.open,
      shortcut: LAYOUT_SHORTCUT_IDS.createReminder,
      disabledReason: reminderBlockReason(selectionReminder.plan)
    },
    {
      key: 'duplicate',
      label: t('bed.layout.duplicate_selection'),
      icon: <Icon name="content_copy" decorative />,
      onSelect: () => placement.duplicateSelectedCrops(),
      shortcut: LAYOUT_SHORTCUT_IDS.duplicateCrops,
      disabledReason: duplicateBlockReason(placement.cropDetails.status)
    },
    {
      key: 'delete',
      label: t('bed.layout.delete_selection'),
      icon: <Icon name="delete" decorative />,
      onSelect: () => placement.deleteSelectedCrops(),
      shortcut: LAYOUT_SHORTCUT_IDS.deleteCrops,
      danger: true
    }
  ];
  return actions.filter(({ onSelect }) => onSelect !== undefined);
}
