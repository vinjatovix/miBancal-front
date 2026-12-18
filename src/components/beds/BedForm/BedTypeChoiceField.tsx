import type { ReactElement } from 'react';

import { t } from '../../../i18n/core/t';
import type { BedType } from '../../../types/Bed/Bed';

import './bedTypeChoiceField.css';

export type BedTypeChoice = Extract<BedType, 'raised_bed' | 'in_ground'>;

const BED_TYPE_CHOICES: readonly BedTypeChoice[] = ['raised_bed', 'in_ground'];

export interface BedTypeChoiceFieldProps {
  readonly idPrefix: string;
  readonly value: BedTypeChoice;
  readonly onChange: (value: BedTypeChoice) => void;
}

export default function BedTypeChoiceField({
  idPrefix,
  value,
  onChange
}: BedTypeChoiceFieldProps): ReactElement {
  const name = `${idPrefix}-bed-type-choice`;
  return (
    <fieldset className="bed-type-choice" role="radiogroup">
      <legend className="bed-create-drawer__label">
        {t('bed.form.type_label')}
      </legend>
      {BED_TYPE_CHOICES.map((choice) => (
        <label key={choice} className="bed-type-choice__option">
          <input
            type="radio"
            name={name}
            value={choice}
            checked={value === choice}
            onChange={() => onChange(choice)}
          />
          <span>{t(`bed.form.type_choice.${choice}`)}</span>
        </label>
      ))}
    </fieldset>
  );
}
