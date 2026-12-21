import { useId, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import { ClearFiltersButton } from '../../../../shared/components/ClearFiltersButton';
import Icon from '../../../../shared/components/Icon/Icon';
import Select from '../../../../shared/components/Select/Select';
import {
  LOG_TYPES,
  isLogType
} from '../../../../types/CultivationLog/cultivationLogValues';
import type { LogGarden } from '../../hooks/useLogGarden';
import {
  changeBedFilter,
  type CultivationLogFilters
} from '../../utils/cultivationLogFilters';
import {
  cropLabel,
  logBedOptionLabel,
  logTypeText
} from '../../utils/cultivationLogTexts';
import LogCropPicker from '../LogCropPicker/LogCropPicker';

import './logFilters.css';

export interface LogFiltersProps {
  readonly filters: CultivationLogFilters;
  readonly garden: LogGarden;
  readonly today: string;
  readonly activeFilterCount: number;
  readonly onChange: (filters: CultivationLogFilters) => void;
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
  garden,
  today,
  activeFilterCount,
  onChange,
  onClear
}: LogFiltersProps) {
  const titleId = useId();
  const panelId = useId();
  const typeId = useId();
  const bedId = useId();
  const [isExpanded, setIsExpanded] = useState(false);
  const chosenBed = filters.bedId;
  const ofChosenBed = <T extends { readonly bedId: string }>(
    groups: readonly T[]
  ) =>
    chosenBed ? groups.filter((group) => group.bedId === chosenBed) : groups;
  const isUnlistedBed =
    chosenBed !== undefined &&
    garden.status !== 'loading' &&
    !garden.bedsById.has(chosenBed);
  const panelClass = isExpanded
    ? 'log-filters__panel'
    : 'log-filters__panel log-filters__panel--collapsed';

  return (
    <section className="log-filters" aria-labelledby={titleId}>
      <h2 id={titleId} className="log-filters__title">
        {t('cultivationLog.filters.title')}
      </h2>
      <button
        type="button"
        className="log-filters__toggle"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => setIsExpanded((current) => !current)}
      >
        <Icon name="clear_all" decorative />
        {activeFilterCount > 0
          ? t('cultivationLog.filters.toggle', {
              count: String(activeFilterCount)
            })
          : t('cultivationLog.filters.title')}
      </button>
      <div id={panelId} className={panelClass}>
        <div className="log-filters__group">
          <label htmlFor={typeId} className="log-filters__label">
            {t('cultivationLog.filters.type')}
          </label>
          <Select
            id={typeId}
            value={filters.type ?? ''}
            placeholder={t('cultivationLog.filters.allTypes')}
            options={LOG_TYPES.map((type) => ({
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
          <label htmlFor={bedId} className="log-filters__label">
            {t('cultivationLog.picker.bed')}
          </label>
          <Select
            id={bedId}
            value={chosenBed ?? ''}
            placeholder={t('cultivationLog.filters.all')}
            options={garden.beds.map((bed) => ({
              value: bed.id,
              label: logBedOptionLabel(bed)
            }))}
            onChange={(event) =>
              onChange(
                changeBedFilter(
                  filters,
                  event.target.value || undefined,
                  (cropId) => garden.cropsById.get(cropId)?.bedId
                )
              )
            }
          >
            {isUnlistedBed && (
              <option value={chosenBed}>
                {t('cultivationLog.filters.bedUnavailable')}
              </option>
            )}
          </Select>
        </div>
        <div className="log-filters__group">
          <LogCropPicker
            activeGroups={ofChosenBed(garden.activeGroups)}
            retiredGroups={ofChosenBed(garden.retiredGroups)}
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
      </div>
    </section>
  );
}
