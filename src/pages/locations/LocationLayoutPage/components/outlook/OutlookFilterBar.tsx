import { useId, type JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import Select from '../../../../../shared/components/Select/Select';
import type {
  OutlookFilterOption,
  OutlookScope
} from '../../hooks/useOutlookFilters';
import './outlookFilterBar.css';

export interface OutlookFilterBarProps {
  readonly scope: OutlookScope;
  readonly onScopeChange: (scope: OutlookScope) => void;
  readonly bedId?: string | null;
  readonly availableBeds?: readonly OutlookFilterOption[];
  readonly onBedChange?: (bedId: string | null) => void;
}

function scopeButtonClass(active: boolean): string {
  return active
    ? 'outlook-filter-bar__btn outlook-filter-bar__btn--active'
    : 'outlook-filter-bar__btn';
}

export default function OutlookFilterBar({
  scope,
  onScopeChange,
  bedId,
  availableBeds = [],
  onBedChange
}: OutlookFilterBarProps): JSX.Element {
  const bedSelectId = useId();

  return (
    <div className="outlook-filter-bar">
      <fieldset
        className="outlook-filter-bar__scope-group"
        aria-label={t('anomalyOutlook.filters.scopeLabel')}
      >
        <button
          type="button"
          className={scopeButtonClass(scope === 'all')}
          aria-pressed={scope === 'all'}
          onClick={() => onScopeChange('all')}
        >
          {t('anomalyOutlook.filters.scopeAll')}
        </button>
        <button
          type="button"
          className={scopeButtonClass(scope === 'crops')}
          aria-pressed={scope === 'crops'}
          onClick={() => onScopeChange('crops')}
        >
          {t('anomalyOutlook.filters.scopeCrops')}
        </button>
      </fieldset>

      {onBedChange && (
        <div className="outlook-filter-bar__bed-group">
          <label
            htmlFor={bedSelectId}
            className="outlook-filter-bar__bed-label"
          >
            {t('anomalyOutlook.filters.bedLabel')}
          </label>
          <Select
            id={bedSelectId}
            selectSize="sm"
            value={bedId ?? ''}
            placeholder={t('anomalyOutlook.filters.allBeds')}
            options={availableBeds.map((bed) => ({
              value: bed.id,
              label: bed.name
            }))}
            onChange={(event) => onBedChange(event.target.value || null)}
            disabled={availableBeds.length === 0}
          />
        </div>
      )}
    </div>
  );
}
