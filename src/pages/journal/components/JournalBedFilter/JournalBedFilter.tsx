import { t } from '../../../../i18n/core/t';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import type { BedOption } from '../../../../shared/utils/gardenLookup';
import type { LogGarden } from '../../../cultivationLog/hooks/useLogGarden';
import { logBedOptionLabel } from '../../../cultivationLog/utils/cultivationLogTexts';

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
  const isLoading = garden.status === 'loading' || garden.isSharedLoading;
  const isUnlisted =
    bedId !== undefined && !isLoading && !garden.bedsById.has(bedId);

  return (
    <SelectField
      density="compact"
      label={t('journal.bed.label')}
      value={isLoading ? '' : (bedId ?? '')}
      disabled={isLoading}
      placeholder={t(isLoading ? 'journal.bed.loading' : 'journal.bed.all')}
      options={beds.map((bed) => ({
        value: bed.id,
        label: logBedOptionLabel(bed)
      }))}
      onChange={(value) => onChange(value || undefined)}
    >
      {isUnlisted && (
        <option value={bedId}>{t('journal.bed.unavailable')}</option>
      )}
    </SelectField>
  );
}
