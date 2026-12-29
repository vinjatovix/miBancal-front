import { t } from '../../../../i18n/core/t';
import { ClearFiltersButton } from '../../../../shared/components/ClearFiltersButton';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import {
  LOG_TYPES,
  isLogType
} from '../../../../types/CultivationLog/cultivationLogValues';
import type { LogGarden } from '../../hooks/useLogGarden';
import type { LogCropGroup } from '../../utils/logGarden';
import type { LogPanelFilters } from '../../utils/cultivationLogFilters';
import { cropLabel, logTypeText } from '../../utils/cultivationLogTexts';
import LogCropPicker from '../LogCropPicker/LogCropPicker';
import JournalDateRange from '../../../journal/components/JournalDateRange/JournalDateRange';

import '../../../journal/styles/journalFilters.css';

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
  const ofOfferedBeds = (groups: readonly LogCropGroup[]) =>
    groups.filter(({ bedId }) =>
      chosenBed ? bedId === chosenBed : (offeredBedIds?.has(bedId) ?? true)
    );

  return (
    <section
      className="journal-filters"
      aria-label={t('cultivationLog.filters.region')}
    >
      <div className="journal-filters__group">
        <SelectField
          density="compact"
          label={t('cultivationLog.filters.type')}
          value={filters.type ?? ''}
          placeholder={t('cultivationLog.filters.allTypes')}
          options={Object.values(LOG_TYPES).map((type) => ({
            value: type,
            label: logTypeText(type)
          }))}
          onChange={(value) =>
            onChange({ ...filters, type: isLogType(value) ? value : undefined })
          }
        />
      </div>
      <div className="journal-filters__group">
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
      <JournalDateRange
        from={filters.from}
        to={filters.to}
        today={today}
        hasShortcut
        onChange={(range) => onChange({ ...filters, ...range })}
      />
      {activeFilterCount > 0 && (
        <ClearFiltersButton
          className="journal-filters__clear"
          label={t('cultivationLog.filters.clear')}
          onClear={onClear}
        />
      )}
    </section>
  );
}
