import { useCallback } from 'react';

import { t } from '../../../../i18n/core/t';
import FormDialog from '../../../../shared/components/FormDialog/FormDialog';
import SelectField from '../../../../shared/components/SelectField/SelectField';
import TextArea from '../../../../shared/components/TextArea/TextArea';
import TextField from '../../../../shared/components/TextField/TextField';
import type { CultivationLogEntry } from '../../../../types/CultivationLog/CultivationLogEntry';
import {
  RECORDABLE_LOG_TYPES,
  isRecordableLogType
} from '../../../../types/CultivationLog/cultivationLogValues';
import { useLogCatalogs } from '../../hooks/useLogCatalogs';
import type { LogGarden } from '../../hooks/useLogGarden';
import { useLogForm } from '../../hooks/useLogForm';
import { logTypeText } from '../../utils/cultivationLogTexts';
import { asksForSpecies } from '../../utils/logForm';
import { logFormErrorTexts } from '../../utils/logFormTexts';
import LogDetailFields from './LogDetailFields';
import LogPlaceFields from './LogPlaceFields';
import LogSpeciesField from './LogSpeciesField';

export interface LogFormDialogProps {
  readonly garden: LogGarden;
  readonly today: string;
  readonly onClose: () => void;
  readonly onBeforeSave?: () => void;
  readonly onSaved: (entry: CultivationLogEntry) => void;
}

const BOTH_CATALOGS = { gardenInputs: true, anomalies: true } as const;

export default function LogFormDialog({
  garden,
  today,
  onClose,
  onBeforeSave,
  onSaved
}: LogFormDialogProps) {
  const catalogs = useLogCatalogs(BOTH_CATALOGS);
  const anomaliesBySlug = catalogs.anomalies.bySlug;
  const categoryOf = useCallback(
    (slug: string) => anomaliesBySlug.get(slug)?.category,
    [anomaliesBySlug]
  );
  const form = useLogForm({
    today,
    cropsById: garden.cropsById,
    categoryOf,
    onBeforeSave,
    onSaved
  });
  const { values, isSaving, change } = form;
  const errors = logFormErrorTexts(form.errors, today);

  return (
    <FormDialog
      title={t('cultivationLog.form.title')}
      submitText={t('cultivationLog.form.save')}
      cancelText={t('cultivationLog.form.cancel')}
      isSaving={isSaving}
      errorFocusRequest={form.focusRequest}
      onSubmit={() => void form.submit()}
      onClose={onClose}
    >
      <LogPlaceFields
        values={values}
        errors={errors}
        garden={garden}
        today={today}
        onChange={change}
      />
      <SelectField
        density="compact"
        label={t('cultivationLog.form.type')}
        value={values.type}
        placeholder={t('cultivationLog.picker.choose')}
        options={RECORDABLE_LOG_TYPES.map((type) => ({
          value: type,
          label: logTypeText(type)
        }))}
        error={errors.type}
        onChange={(type) =>
          change({ type: isRecordableLogType(type) ? type : '' })
        }
      />
      <TextField
        density="compact"
        type="date"
        label={t('cultivationLog.form.day')}
        max={today}
        value={values.date}
        error={errors.date}
        onChange={(date) => change({ date })}
      />
      {asksForSpecies(values) && (
        <LogSpeciesField
          key={values.bedId}
          values={values}
          errors={errors}
          garden={garden}
          onChange={change}
        />
      )}
      <LogDetailFields
        values={values}
        errors={errors}
        catalogs={catalogs}
        onChange={change}
      />
      <TextArea
        density="compact"
        label={t('cultivationLog.form.notes')}
        value={values.notes}
        error={errors.notes}
        onChange={(notes) => change({ notes })}
      />
    </FormDialog>
  );
}
