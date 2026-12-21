import { useId, useState } from 'react';

import PlantRelationSearchCombobox from '../../../../components/plants/PlantRelationSearchCombobox/PlantRelationSearchCombobox';
import { t } from '../../../../i18n/core/t';
import Select from '../../../../shared/components/Select/Select';
import { describedBy } from '../../../../shared/utils/describedBy';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import type { LogGarden } from '../../hooks/useLogGarden';
import type { LogFormValues } from '../../utils/logForm';
import type { LogFormErrors } from '../../utils/validateLogForm';
import LogFieldError from './LogFieldError';
import LogFieldLoadError from './LogFieldLoadError';

export interface LogSpeciesFieldProps {
  readonly values: LogFormValues;
  readonly errors: LogFormErrors;
  readonly garden: LogGarden;
  readonly today: string;
  readonly onChange: (patch: Partial<LogFormValues>) => void;
}

const OTHER_SPECIES = 'other';

function suggestedSpecies(garden: LogGarden, bedId: string) {
  return (garden.speciesByBed.get(bedId) ?? [])
    .flatMap((plantId) => {
      const plant = garden.plantsById.get(plantId);
      return plant?.status === 'ACTIVE'
        ? [{ value: plant.id, label: plant.identity.name.primary }]
        : [];
    })
    .sort((left, right) => left.label.localeCompare(right.label, 'es'));
}

export default function LogSpeciesField({
  values,
  errors,
  garden,
  today,
  onChange
}: LogSpeciesFieldProps) {
  const selectId = useId();
  const searchId = useId();
  const errorId = useId();
  const [searchedPlant, setSearchedPlant] = useState<PlantListItem | null>(
    null
  );
  const [isSearching, setIsSearching] = useState(false);
  const label = t(
    values.type === 'harvest'
      ? 'cultivationLog.form.species'
      : 'cultivationLog.form.speciesOptional'
  );
  const suggestions = garden.plantsError
    ? []
    : suggestedSpecies(garden, values.bedId);
  const hasSuggestions = suggestions.length > 0 || garden.arePlantsLoading;
  const showsSearch = !hasSuggestions || isSearching;
  const errorLink = describedBy(errors.plantId && errorId);

  function chooseSuggestion(value: string): void {
    setIsSearching(value === OTHER_SPECIES);
    setSearchedPlant(null);
    onChange({ plantId: value === OTHER_SPECIES ? '' : value });
  }

  return (
    <div className="log-form__field">
      {hasSuggestions && (
        <>
          <label htmlFor={selectId} className="log-form__label">
            {label}
          </label>
          <Select
            id={selectId}
            value={isSearching ? OTHER_SPECIES : values.plantId}
            disabled={garden.arePlantsLoading}
            placeholder={t(
              garden.arePlantsLoading
                ? 'cultivationLog.entry.loading'
                : 'cultivationLog.picker.choose'
            )}
            options={[
              ...suggestions,
              {
                value: OTHER_SPECIES,
                label: t('cultivationLog.form.otherSpecies')
              }
            ]}
            isInvalid={errors.plantId !== undefined && !isSearching}
            aria-describedby={isSearching ? undefined : errorLink}
            onChange={(event) => chooseSuggestion(event.target.value)}
          />
        </>
      )}
      {showsSearch && (
        <>
          <label htmlFor={searchId} className="log-form__label">
            {hasSuggestions ? t('cultivationLog.form.speciesSearch') : label}
          </label>
          <PlantRelationSearchCombobox
            inputId={searchId}
            selectedPlant={searchedPlant}
            onlyActive
            isInvalid={errors.plantId !== undefined}
            describedBy={errorLink}
            onSelectPlant={(plant) => {
              setSearchedPlant(plant);
              onChange({ plantId: plant?.id ?? '' });
            }}
          />
        </>
      )}
      <LogFieldError
        id={errorId}
        field="plantId"
        error={errors.plantId}
        today={today}
      />
      {Boolean(garden.plantsError) && (
        <LogFieldLoadError
          text={t('cultivationLog.loadErrors.plants')}
          onRetry={garden.retryPlants}
        />
      )}
    </div>
  );
}
