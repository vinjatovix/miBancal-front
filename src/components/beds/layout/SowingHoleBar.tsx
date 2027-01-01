import {
  useId,
  useMemo,
  type ChangeEvent,
  type JSX,
  type ReactNode
} from 'react';

import { t } from '../../../i18n/core/t';
import Button from '../../../shared/components/Button/Button';
import Select, {
  type SelectOption
} from '../../../shared/components/Select/Select';
import { useIsControlLocked } from '../../../shared/hooks/controlLock';
import {
  seedLotExpiryText,
  seedLotOptions
} from '../../../shared/utils/seedLot/seedLotPresentation';
import { todayCalendarDate } from '../../../shared/utils/todayCalendarDate';
import type { SeedLot } from '../../../types/SeedLot/SeedLot';
import {
  SOWING_HOLE_BAR_VARIANTS,
  type SowingHoleBarVariant
} from './sowingHoleBarVariants';
import './sowingHoleBar.css';

export interface SowingHoleBarProps {
  readonly seedsText: string;
  readonly onSeedsTextChange: (text: string) => void;
  readonly isValid: boolean;
  readonly isLoading: boolean;
  readonly seedLotId?: string | null;
  readonly onSeedLotChange?: (id: string | null) => void;
  readonly seedLots?: readonly SeedLot[];
  readonly isSeedLotsLoading?: boolean;
  readonly isSeedLotsError?: boolean;
  readonly onRetrySeedLots?: () => void;
  readonly variant?: SowingHoleBarVariant;
  readonly dayField?: ReactNode;
}

export default function SowingHoleBar({
  seedsText,
  onSeedsTextChange,
  isValid,
  isLoading,
  seedLotId,
  onSeedLotChange,
  seedLots,
  isSeedLotsLoading = false,
  isSeedLotsError = false,
  onRetrySeedLots,
  variant = SOWING_HOLE_BAR_VARIANTS.bar,
  dayField
}: SowingHoleBarProps): JSX.Element {
  const isLocked = useIsControlLocked();
  const inputId = useId();
  const errorId = useId();
  const lotSelectId = useId();
  const lotExpiryId = useId();

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onSeedsTextChange(e.target.value);
  };

  const today = useMemo(() => todayCalendarDate(), []);

  const lotOptions = useMemo<readonly SelectOption[]>(() => {
    if (!seedLots) return [];
    return [
      { value: '', label: t('seeds.sowing.lot_none') },
      ...seedLotOptions(seedLots, today)
    ];
  }, [seedLots, today]);
  const lotExpiry = seedLotExpiryText(seedLots ?? [], seedLotId ?? '', today);

  const hasSeedLotControl = Boolean(
    seedLots || isSeedLotsLoading || isSeedLotsError
  );

  return (
    <div
      className={
        variant === SOWING_HOLE_BAR_VARIANTS.column
          ? 'sowing-hole-bar sowing-hole-bar--column'
          : 'sowing-hole-bar'
      }
    >
      {dayField}
      <div className="sowing-hole-bar__field">
        <label htmlFor={inputId} className="sowing-hole-bar__label">
          {t('seeds.sowing.seeds_per_hole')}
        </label>
        <input
          id={inputId}
          type="number"
          min={1}
          max={20}
          step={1}
          className="sowing-hole-bar__input"
          value={isLoading ? '' : seedsText}
          placeholder={isLoading ? t('seeds.sowing.calculating') : undefined}
          disabled={isLoading}
          readOnly={isLocked}
          aria-disabled={isLocked || undefined}
          onChange={handleChange}
          aria-invalid={!isValid && !isLoading}
          aria-describedby={!isValid && !isLoading ? errorId : undefined}
        />
      </div>
      {!isValid && !isLoading && (
        <span id={errorId} className="sowing-hole-bar__error" role="alert">
          {t('seeds.sowing.seeds_per_hole_invalid')}
        </span>
      )}

      {hasSeedLotControl && isSeedLotsLoading && (
        <span className="sowing-hole-bar__lot-status">
          {t('seeds.sowing.lots_loading')}
        </span>
      )}

      {hasSeedLotControl && !isSeedLotsLoading && isSeedLotsError && (
        <div className="sowing-hole-bar__lot-error">
          <span role="alert">{t('seeds.sowing.lots_error')}</span>
          {onRetrySeedLots && (
            <Button size="sm" variant="neutral" onClick={onRetrySeedLots}>
              {t('seeds.sowing.lots_retry')}
            </Button>
          )}
        </div>
      )}

      {hasSeedLotControl &&
        !isSeedLotsLoading &&
        !isSeedLotsError &&
        seedLots?.length === 0 && (
          <span className="sowing-hole-bar__lot-status">
            {t('seeds.sowing.lots_empty')}
          </span>
        )}

      {hasSeedLotControl &&
        !isSeedLotsLoading &&
        !isSeedLotsError &&
        (seedLots?.length ?? 0) > 0 && (
          <div className="sowing-hole-bar__field">
            <label htmlFor={lotSelectId} className="sowing-hole-bar__label">
              {t('seeds.sowing.lot_label')}
            </label>
            <Select
              id={lotSelectId}
              selectSize="sm"
              value={seedLotId ?? ''}
              aria-disabled={isLocked || undefined}
              onChange={(e) => {
                if (!isLocked) onSeedLotChange?.(e.target.value || null);
              }}
              options={lotOptions}
              aria-describedby={lotExpiry ? lotExpiryId : undefined}
            />
            {lotExpiry && (
              <span id={lotExpiryId} className="sowing-hole-bar__lot-status">
                {lotExpiry}
              </span>
            )}
          </div>
        )}
    </div>
  );
}
