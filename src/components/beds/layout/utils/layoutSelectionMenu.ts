import { t } from '../../../../i18n/core/t';
import type { BedPlacement } from '../../../../shared/utils/bedShape/bedShapeTypes';
import { greenhouseToPlacement } from '../../../../shared/utils/greenhouse/greenhousePlacement';
import {
  bedActions,
  type BedAction,
  type BedActionHandlers
} from '../bedActionItems';
import type { ResolvedBed, ResolvedGreenhouse } from './layoutTypes';

export interface SelectionMenuModel {
  readonly key: string;
  readonly placement: BedPlacement;
  readonly itemName: string;
  readonly actions: readonly BedAction[];
  readonly triggerLabel?: string;
}

export interface SelectionMenuInput {
  readonly selectedBed?: ResolvedBed;
  readonly selectedGreenhouse?: ResolvedGreenhouse;
  readonly interactive: boolean;
  readonly showBedActions: boolean;
  readonly bedHandlers: BedActionHandlers;
  readonly greenhouseActions?: readonly BedAction[];
}

export function selectionMenu({
  selectedBed,
  selectedGreenhouse,
  interactive,
  showBedActions,
  bedHandlers,
  greenhouseActions
}: SelectionMenuInput): SelectionMenuModel | null {
  if (selectedBed && showBedActions) {
    const handlers = interactive
      ? bedHandlers
      : { onViewAnomalies: bedHandlers.onViewAnomalies };
    return {
      key: selectedBed.id,
      placement: selectedBed,
      itemName: selectedBed.name,
      actions: bedActions(handlers)
    };
  }
  if (!selectedGreenhouse || !interactive || !greenhouseActions) return null;
  return {
    key: selectedGreenhouse.id,
    placement: greenhouseToPlacement(selectedGreenhouse),
    itemName: selectedGreenhouse.name,
    actions: greenhouseActions,
    triggerLabel: t('bed.layout.greenhouse.actions.trigger', {
      name: selectedGreenhouse.name
    })
  };
}
