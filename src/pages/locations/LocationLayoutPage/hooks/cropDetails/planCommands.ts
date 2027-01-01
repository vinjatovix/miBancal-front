import type { LayoutMode } from '../../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../../i18n/core/t';
import { PLANTING_TOOLS } from '../../../../../types/PlantInstance/brushSelectionTypes';
import { selectedCropIdsOf } from '../interaction/interactionView';
import type { LayoutInteraction } from '../interaction/useLayoutInteraction';
import { transplantBlockReason } from '../transplantBlockReason';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import type { LayoutTransplant } from '../useLayoutTransplant';
import { duplicateBlockReason } from './duplicateBlockReason';
import type { PlanCommands } from './planActions';

type Placement = ReturnType<typeof useLayoutPlantPlacement>;

interface PlanCommandSources {
  readonly interaction: Pick<LayoutInteraction, 'getState'>;
  readonly placement: Placement;
  readonly transplant: Pick<LayoutTransplant, 'open' | 'block'>;
  readonly frameBed: (bedId: string) => void;
  readonly changeMode: (mode: LayoutMode) => void;
  readonly closeSheet: () => void;
  readonly notify: (message: string) => void;
  readonly isMobile: boolean;
}

function futureEntryNotice(count: number): string {
  return count === 1
    ? t('bed.layout.retire_future_excluded_one')
    : t('bed.layout.retire_future_excluded', { count: String(count) });
}

export function buildPlanCommands({
  interaction,
  placement,
  transplant,
  frameBed,
  changeMode,
  closeSheet,
  notify,
  isMobile
}: PlanCommandSources): PlanCommands {
  const { retirement } = placement;
  return {
    save: () => {
      if (placement.hasChanges) void placement.save();
    },
    changeSelection: (ids) =>
      ids.size === 0
        ? placement.clearSelection()
        : placement.selectCropIds(ids),
    markUnplaced: (bedId, cropIds) => {
      const isBedMarked = placement.selectedUnplacedCrops.some(
        (crop) => crop.bedId === bedId
      );
      placement.markUnplaced(bedId, cropIds);
      const selectedIds = selectedCropIdsOf(interaction.getState());
      const isMarked = cropIds.some((id) => selectedIds.has(id));
      if (isMarked && !isBedMarked) frameBed(bedId);
    },
    changeMode,
    changeTool: placement.setToolMode,
    choosePlant: placement.selectPalettePlant,
    transplant: () => {
      const reason = transplantBlockReason(transplant.block);
      if (reason) notify(reason);
      else transplant.open();
    },
    retire: () => {
      if (retirement.canRetire) retirement.open();
      else notify(futureEntryNotice(placement.selectedCropCount));
    },
    thinHole: (seedId, keepIds) => {
      const seed = placement.holeSelection?.crops.find(
        ({ id }) => id === seedId
      );
      if (seed) retirement.openThinning(seed, keepIds);
    },
    duplicate: () => {
      const reason = duplicateBlockReason(placement.cropDetails.status);
      if (reason) notify(reason);
      else placement.duplicateSelectedCrops();
    },
    delete: (seedId, keepIds) => {
      if (seedId && keepIds) placement.removeSeed(seedId, keepIds);
      else placement.deleteSelectedCrops();
    },
    closeSheet,
    dropPlant: (drop) =>
      drop((cropIds) => {
        if (isMobile) return;
        placement.setToolMode(PLANTING_TOOLS.select);
        placement.selectCropIds(new Set(cropIds));
      }),
    changeStatus: placement.changeSelectedCropsStatus,
    undo: placement.undo
  };
}
