import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../../../shared/auth/useAuth';
import { seedLotKeys } from '../../../../shared/reactQuery/seedLotKeys';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

export interface RejectedLotItem {
  readonly lotId: string;
  readonly plantId: string;
  readonly plantName: string;
}

export interface UseSeedLotCorrectionParams {
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly replacePendingSeedLot: (oldId: string, newId: string | null) => void;
}

export interface UseSeedLotCorrectionReturn {
  readonly isOpen: boolean;
  readonly items: readonly RejectedLotItem[];
  readonly open: (rejectedLotIds: readonly string[]) => void;
  readonly close: () => void;
  readonly confirm: (replacements: ReadonlyMap<string, string | null>) => void;
}

export function useSeedLotCorrection({
  effectiveCropsByBed,
  replacePendingSeedLot
}: UseSeedLotCorrectionParams): UseSeedLotCorrectionReturn {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<readonly RejectedLotItem[]>([]);

  const open = useCallback(
    (rejectedLotIds: readonly string[]) => {
      const allCrops = [...effectiveCropsByBed.values()].flat();
      const rejectedItems: RejectedLotItem[] = [];

      for (const lotId of rejectedLotIds) {
        const crop = allCrops.find((c) => c.seedLotId === lotId);
        if (crop) {
          rejectedItems.push({
            lotId,
            plantId: crop.plantId,
            plantName: crop.commonName
          });
          if (userId) {
            void queryClient.invalidateQueries({
              queryKey: seedLotKeys.list(userId, { plantId: crop.plantId })
            });
            void queryClient.invalidateQueries({
              queryKey: seedLotKeys.detail(userId, lotId)
            });
          }
        }
      }

      setItems(rejectedItems);
      setIsOpen(true);
    },
    [effectiveCropsByBed, queryClient, userId]
  );

  const close = useCallback(() => {
    setIsOpen(false);
    setItems([]);
  }, []);

  const confirm = useCallback(
    (replacements: ReadonlyMap<string, string | null>) => {
      for (const [oldId, newId] of replacements) {
        replacePendingSeedLot(oldId, newId);
      }
      close();
    },
    [replacePendingSeedLot, close]
  );

  return {
    isOpen,
    items,
    open,
    close,
    confirm
  };
}
