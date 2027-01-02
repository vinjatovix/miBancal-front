import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/reminderCompletion';
import Checkbox from '../../../../shared/components/Checkbox/Checkbox';
import LogQuantityField from '../../../cultivationLog/components/LogFormDialog/LogQuantityField';
import { logFieldErrorText } from '../../../cultivationLog/utils/logFormTexts';
import {
  harvestRowOf,
  type CompletionFormErrors,
  type HarvestRow,
  type HarvestRows,
  type SpeciesChoice
} from '../../utils/completionForm';

import './harvestFields.css';

export interface HarvestFieldsProps {
  readonly species: readonly SpeciesChoice[];
  readonly rows: HarvestRows;
  readonly errors: CompletionFormErrors;
  readonly today: string;
  readonly onChange: (plantId: string, row: HarvestRow) => void;
}

export default function HarvestFields({
  species,
  rows,
  errors,
  today,
  onChange
}: HarvestFieldsProps) {
  return (
    <fieldset className="harvest-fields">
      <legend className="harvest-fields__legend">
        {t('reminderCompletion.form.species')}
      </legend>
      {errors.noSpecies && (
        <p className="harvest-fields__error" role="alert">
          {t('reminderCompletion.form.errors.species')}
        </p>
      )}
      {species.map(({ plantId, name }) => {
        const row = harvestRowOf(rows, plantId, species);
        const error = errors.species[plantId];
        const label = name ?? t('reminder.card.plantUnavailable');
        return (
          <div key={plantId} className="harvest-fields__row">
            <Checkbox
              label={label}
              checked={row.isPicked}
              indeterminate={false}
              disabled={false}
              onChange={(isPicked) => onChange(plantId, { ...row, isPicked })}
            />
            {row.isPicked && (
              <LogQuantityField
                label={t('reminderCompletion.form.kilos', { name: label })}
                value={row.kilos}
                error={error && logFieldErrorText('grams', error, today)}
                onChange={(kilos) => onChange(plantId, { ...row, kilos })}
              />
            )}
          </div>
        );
      })}
      {species.length > 1 && (
        <p className="harvest-fields__hint">
          {t('reminderCompletion.form.closesAll')}
        </p>
      )}
    </fieldset>
  );
}
