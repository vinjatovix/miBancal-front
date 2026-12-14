import { useCallback } from 'react';

import { t } from '../../../../i18n/core/t';
import { getSeedLot } from '../../../../services/seedLots.service';
import { ApiError } from '../../../../shared/errors/ApiError';
import { toastActions } from '../../../../shared/toast/useToast';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

export function useDuplicatedLotCheck() {
  const checkDeletedLots = useCallback(
    async (
      crops: readonly CropPlacementItem[]
    ): Promise<ReadonlySet<string>> => {
      const lotIds = Array.from(
        new Set(
          crops
            .map((c) => c.seedLotId)
            .filter((id): id is string => Boolean(id))
        )
      );

      if (lotIds.length === 0) return new Set();

      const deleted = new Set<string>();
      let has404 = false;

      await Promise.all(
        lotIds.map(async (lotId) => {
          try {
            await getSeedLot(lotId);
          } catch (error) {
            if (error instanceof ApiError && error.status === 404) {
              deleted.add(lotId);
              has404 = true;
            }
          }
        })
      );

      if (has404) {
        toastActions.showToast({
          message: t('seeds.sowing.lot_deleted_notice'),
          variant: 'warning'
        });
      }

      return deleted;
    },
    []
  );

  return { checkDeletedLots };
}
