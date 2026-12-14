import { useMemo, type JSX } from 'react';
import { useQueries } from '@tanstack/react-query';

import SeedLotRejectedDialog, {
  type RejectedLotDialogItem
} from '../../../../components/beds/layout/SeedLotRejectedDialog';
import { t } from '../../../../i18n/core/t';
import { getAllSeedLotsByPlant } from '../../../../services/seedLots.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { seedLotKeys } from '../../../../shared/reactQuery/seedLotKeys';
import {
  isSeedLotExpired,
  orderSeedLotsForSowing,
  seedLotLabel
} from '../../../../shared/utils/seedLot/seedLotPresentation';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import type { RejectedLotItem } from '../hooks/useSeedLotCorrection';

export interface SeedLotRejectedDialogContainerProps {
  readonly isOpen: boolean;
  readonly items: readonly RejectedLotItem[];
  readonly onConfirm: (
    replacements: ReadonlyMap<string, string | null>
  ) => void;
  readonly onCancel: () => void;
}

export default function SeedLotRejectedDialogContainer({
  isOpen,
  items,
  onConfirm,
  onCancel
}: SeedLotRejectedDialogContainerProps): JSX.Element | null {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const results = useQueries({
    queries: items.map((item) => ({
      queryKey: seedLotKeys.list(userId, { plantId: item.plantId, all: true }),
      queryFn: () => getAllSeedLotsByPlant(item.plantId),
      enabled: Boolean(userId && item.plantId && isOpen)
    }))
  });

  const today = useMemo(() => todayCalendarDate(), []);

  const dialogItems: readonly RejectedLotDialogItem[] = useMemo(() => {
    return items.map((item, index) => {
      const lots = results[index]?.data ?? [];
      const validLots = lots.filter((lot) => lot.id !== item.lotId);
      const ordered = orderSeedLotsForSowing(validLots, today);
      const availableLots = ordered.map((lot) => ({
        id: lot.id,
        label: isSeedLotExpired(lot, today)
          ? `${seedLotLabel(lot)} (${t('seeds.sowing.lot_expired_tag')})`
          : seedLotLabel(lot)
      }));

      return {
        lotId: item.lotId,
        plantName: item.plantName,
        availableLots
      };
    });
  }, [items, results, today]);

  if (!isOpen || items.length === 0) return null;

  return (
    <SeedLotRejectedDialog
      isOpen={isOpen}
      items={dialogItems}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
