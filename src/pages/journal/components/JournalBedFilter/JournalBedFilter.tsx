import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Select from '../../../../shared/components/Select/Select';
import type { BedOption } from '../../../../shared/utils/gardenLookup';
import type { LogGarden } from '../../../cultivationLog/hooks/useLogGarden';
import { logBedOptionLabel } from '../../../cultivationLog/utils/cultivationLogTexts';

import './journalBedFilter.css';

export interface JournalBedFilterProps {
  readonly garden: LogGarden;
  readonly beds: readonly BedOption[];
  readonly bedId?: string;
  readonly onChange: (bedId: string | undefined) => void;
}

export default function JournalBedFilter({
  garden,
  beds,
  bedId,
  onChange
}: JournalBedFilterProps) {
  const selectId = useId();
  const isLoading = garden.status === 'loading' || garden.isSharedLoading;
  const isUnlisted =
    bedId !== undefined && !isLoading && !garden.bedsById.has(bedId);

  return (
    <div className="journal-bed-filter">
      <label htmlFor={selectId} className="journal-bed-filter__label">
        {t('journal.bed.label')}
      </label>
      <Select
        id={selectId}
        value={isLoading ? '' : (bedId ?? '')}
        disabled={isLoading}
        placeholder={t(isLoading ? 'journal.bed.loading' : 'journal.bed.all')}
        options={beds.map((bed) => ({
          value: bed.id,
          label: logBedOptionLabel(bed)
        }))}
        onChange={(event) => onChange(event.target.value || undefined)}
      >
        {isUnlisted && (
          <option value={bedId}>{t('journal.bed.unavailable')}</option>
        )}
      </Select>
    </div>
  );
}
