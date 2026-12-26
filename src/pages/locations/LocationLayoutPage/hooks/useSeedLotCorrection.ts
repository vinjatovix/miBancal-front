import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth } from '../../../../shared/auth/useAuth';
import { seedLotKeys } from '../../../../shared/reactQuery/seedLotKeys';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { CropCorrections } from './layoutPlantingDraftCorrections';

export interface RejectedLotItem {
  readonly lotId: string;
  readonly plantId: string;
  readonly plantName: string;
}

interface CropsWithLot {
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly corrections: CropCorrections;
  readonly serverById: ReadonlyMap<string, UnplacedCrop>;
}

export interface UseSeedLotCorrectionParams extends CropsWithLot {
  readonly replacePendingSeedLot: (oldId: string, newId: string | null) => void;
}

export interface UseSeedLotCorrectionReturn {
  readonly isOpen: boolean;
  readonly items: readonly RejectedLotItem[];
  readonly open: (rejectedLotIds: readonly string[]) => void;
  readonly close: () => void;
  readonly confirm: (replacements: ReadonlyMap<string, string | null>) => void;
}

function findCropWithLot(
  lotId: string,
  { effectiveCropsByBed, corrections, serverById }: CropsWithLot
): UnplacedCrop | undefined {
  const correctedId = [...corrections].find(
    ([, { changes }]) => changes.seedLotId === lotId
  )?.[0];
  return (
    [...effectiveCropsByBed.values()]
      .flat()
      .find((crop) => crop.seedLotId === lotId) ??
    (correctedId === undefined ? undefined : serverById.get(correctedId))
  );
}

export function useSeedLotCorrection({
  effectiveCropsByBed,
  corrections,
  serverById,
  replacePendingSeedLot
}: UseSeedLotCorrectionParams): UseSeedLotCorrectionReturn {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<readonly RejectedLotItem[]>([]);

  const open = useCallback(
    (rejectedLotIds: readonly string[]) => {
      const rejectedItems = rejectedLotIds.flatMap((lotId) => {
        const crop = findCropWithLot(lotId, {
          effectiveCropsByBed,
          corrections,
          serverById
        });
        if (!crop) return [];
        const { plantId, commonName: plantName } = crop;
        return [{ lotId, plantId, plantName }];
      });

      if (userId) {
        for (const { lotId, plantId } of rejectedItems) {
          void queryClient.invalidateQueries({
            queryKey: seedLotKeys.list(userId, { plantId })
          });
          void queryClient.invalidateQueries({
            queryKey: seedLotKeys.detail(userId, lotId)
          });
        }
      }

      setItems(rejectedItems);
      setIsOpen(true);
    },
    [effectiveCropsByBed, corrections, serverById, queryClient, userId]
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
