import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/reminderCompletion';
import LoadErrorNotice from '../../../../shared/components/Notice/LoadErrorNotice';
import type { HarvestSpecies } from '../../hooks/useHarvestSpecies';
import HarvestFields, { type HarvestFieldsProps } from './HarvestFields';

interface HarvestSectionProps extends Omit<HarvestFieldsProps, 'species'> {
  readonly harvest: HarvestSpecies;
}

export default function HarvestSection({
  harvest,
  ...fields
}: HarvestSectionProps) {
  const { species, isLoading, error, isOnlyMissingThatDay, retry } = harvest;
  const isEmpty = species.length === 0;
  return (
    <>
      <LoadErrorNotice
        error={error}
        text={t('reminderCompletion.form.speciesError')}
        onRetry={retry}
      />
      {isLoading && (
        <output>{t('reminderCompletion.form.speciesLoading')}</output>
      )}
      {isEmpty && !isLoading && !error && (
        <p>
          {t(
            isOnlyMissingThatDay
              ? 'reminderCompletion.form.noSpeciesThatDay'
              : 'reminderCompletion.form.noSpecies'
          )}
        </p>
      )}
      {!isEmpty && !isLoading && (
        <HarvestFields species={species} {...fields} />
      )}
    </>
  );
}
