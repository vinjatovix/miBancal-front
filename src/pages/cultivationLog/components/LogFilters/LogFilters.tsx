import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import { ClearFiltersButton } from '../../../../shared/components/ClearFiltersButton';
import Select from '../../../../shared/components/Select/Select';
import {
  LOG_TYPES,
  isLogType
} from '../../../../types/CultivationLog/cultivationLogValues';
import type { LogGarden } from '../../hooks/useLogGarden';
import type { LogCropGroup } from '../../utils/logGarden';
import type { LogPanelFilters } from '../../utils/cultivationLogFilters';
import { cropLabel, logTypeText } from '../../utils/cultivationLogTexts';
import LogCropPicker from '../LogCropPicker/LogCropPicker';

import './logFilters.css';

export interface LogFiltersProps {
  readonly filters: LogPanelFilters;
  readonly bedId?: string;
  readonly offeredBedIds?: ReadonlySet<string>;
  readonly garden: LogGarden;
  readonly today: string;
  readonly activeFilterCount: number;
  readonly onChange: (filters: LogPanelFilters) => void;
  readonly onClear: () => void;
}

function unlistedCropLabel(garden: LogGarden, cropId: string, today: string) {
  const crop = garden.cropsById.get(cropId);
  return crop
    ? cropLabel(crop, today)
    : t('cultivationLog.filters.cropUnavailable');
}

export default function LogFilters({
  filters,
  bedId: chosenBed,
  offeredBedIds,
  garden,
  today,
  activeFilterCount,
  onChange,
  onClear
}: LogFiltersProps) {
  const typeId = useId();
  const ofOfferedBeds = (groups: readonly LogCropGroup[]) =>
    groups.filter(({ bedId }) =>
      chosenBed ? bedId === chosenBed : (offeredBedIds?.has(bedId) ?? true)
    );

  return (
    <section
      className="log-filters"
      aria-label={t('cultivationLog.filters.region')}
    >
      <div className="log-filters__group">
        <label htmlFor={typeId} className="log-filters__label">
          {t('cultivationLog.filters.type')}
        </label>
        <Select
          id={typeId}
          value={filters.type ?? ''}
          placeholder={t('cultivationLog.filters.allTypes')}
          options={Object.values(LOG_TYPES).map((type) => ({
            value: type,
            label: logTypeText(type)
          }))}
          onChange={(event) => {
            const { value } = event.target;
            onChange({
              ...filters,
              type: isLogType(value) ? value : undefined
            });
          }}
        />
      </div>
      <div className="log-filters__group">
        <LogCropPicker
          activeGroups={ofOfferedBeds(garden.activeGroups)}
          retiredGroups={ofOfferedBeds(garden.retiredGroups)}
          value={filters.plantInstanceId ?? ''}
          today={today}
          placeholder={t('cultivationLog.filters.all')}
          unlistedLabel={
            filters.plantInstanceId &&
            unlistedCropLabel(garden, filters.plantInstanceId, today)
          }
          plantHint={t('cultivationLog.filters.plantHint')}
          bedNames={chosenBed ? undefined : garden.bedsById}
          onChange={(plantInstanceId) =>
            onChange({
              ...filters,
              plantInstanceId: plantInstanceId || undefined
            })
          }
        />
      </div>
      {activeFilterCount > 0 && (
        <ClearFiltersButton
          className="log-filters__clear"
          label={t('cultivationLog.filters.clear')}
          onClear={onClear}
        />
      )}
    </section>
  );
}
