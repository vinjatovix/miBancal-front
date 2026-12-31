import { useCallback } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import { CROP_DETAILS_STATUSES } from '../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { TOAST_VARIANTS } from '../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../shared/toast/useToast';
import type { SelectedCropDetails } from './cropDetails/selectedCropDetails';
import { duplicateSelectedCropsAction } from './duplicateSelectionAction';
import { useDuplicatedLotCheck } from './useDuplicatedLotCheck';

interface UseCropDuplicationParams {
  readonly selectedCropIds: ReadonlySet<string>;
  readonly setSelectedCropIds: (ids: ReadonlySet<string>) => void;
  readonly activeCrops: readonly CropPlacementItem[];
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly cropDetails?: LoadedDetails;
}

type LoadedDetails = Pick<SelectedCropDetails, 'crops' | 'status'>;

const NO_DETAILS: LoadedDetails = {
  crops: [],
  status: CROP_DETAILS_STATUSES.ready
};

function withLoadedData(
  targets: readonly CropPlacementItem[],
  { crops, status }: LoadedDetails
): readonly CropPlacementItem[] {
  if (status !== CROP_DETAILS_STATUSES.ready) return targets;
  const detailsById = new Map(
    crops.map(({ crop, details }) => [crop.id, details])
  );
  return targets.map((target) => {
    const details = detailsById.get(target.id);
    if (!details) return target;
    return {
      ...target,
      variety: details.variety ?? target.variety,
      sownHere: details.sownHere && details.firstTransplantAt === null,
      boughtSeedling: details.boughtSeedling ?? undefined
    };
  });
}

function lacksKnownData(
  targets: readonly CropPlacementItem[],
  { status }: LoadedDetails
): boolean {
  return (
    status === CROP_DETAILS_STATUSES.error &&
    targets.some(
      ({ isNew, variety, sownHere }) =>
        !isNew && (variety === undefined || sownHere === undefined)
    )
  );
}

export function useCropDuplication({
  selectedCropIds,
  setSelectedCropIds,
  activeCrops,
  beds,
  cropsByBed,
  addCrops,
  cropDetails = NO_DETAILS
}: UseCropDuplicationParams): () => void {
  const { checkDeletedLots } = useDuplicatedLotCheck();
  const { showToast } = useToastActions();

  return useCallback(() => {
    const targetCrops = withLoadedData(
      activeCrops.filter((c) => selectedCropIds.has(c.id)),
      cropDetails
    );
    const hasLots = targetCrops.some((c) => Boolean(c.seedLotId));

    const performDuplicate = (deletedLotIds?: ReadonlySet<string>) => {
      const ids = duplicateSelectedCropsAction({
        selectedCropIds,
        activeCrops: targetCrops,
        beds,
        cropsByBed,
        addCrops,
        deletedLotIds
      });
      if (ids.length === 0) return;
      setSelectedCropIds(new Set(ids));
      if (lacksKnownData(targetCrops, cropDetails)) {
        showToast({
          message: t('cropDetails.duplicate.incomplete'),
          variant: TOAST_VARIANTS.warning
        });
      }
    };

    if (!hasLots) {
      performDuplicate();
      return;
    }

    void checkDeletedLots(targetCrops).then(performDuplicate);
  }, [
    selectedCropIds,
    activeCrops,
    beds,
    cropsByBed,
    addCrops,
    cropDetails,
    showToast,
    checkDeletedLots,
    setSelectedCropIds
  ]);
}
