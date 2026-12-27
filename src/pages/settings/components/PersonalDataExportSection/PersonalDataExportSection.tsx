import { IS_LOCATION_SHARING_ENABLED } from '../../../../config/features';
import { t } from '../../../../i18n/core/t';
import { useToastActions } from '../../../../shared/toast/useToast';
import PersonalDataExportAction from './PersonalDataExportAction';

export default function PersonalDataExportSection() {
  const { showSuccessToast } = useToastActions();

  function handleExportedChange(isExported: boolean) {
    if (isExported) showSuccessToast(t('settings.data_export.success'));
  }

  return (
    <section
      className="settings-section personal-data-export"
      aria-labelledby="data-export-heading"
    >
      <h2 id="data-export-heading" className="settings-section-title">
        {t('settings.data_export.section')}
      </h2>
      <p className="settings-section-description">
        {t('settings.data_export.description')}
        {IS_LOCATION_SHARING_ENABLED && ` ${t('settings.data_export.sharing')}`}
      </p>
      <p className="settings-section-description">
        {t('settings.data_export.excluded')}
      </p>
      <PersonalDataExportAction onExportedChange={handleExportedChange} />
    </section>
  );
}
