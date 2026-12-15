import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';
import { useToastActions } from '../../../../shared/toast/useToast';
import { usePersonalDataExport } from '../../hooks/usePersonalDataExport';
import './personalDataExportSection.css';

const ERROR_ID = 'data-export-error';

export default function PersonalDataExportSection() {
  const { isPreparing, requestExport, showError } = usePersonalDataExport();
  const { showSuccessToast } = useToastActions();

  function handleClick() {
    requestExport({
      onSuccess: () => showSuccessToast(t('settings.data_export.success'))
    });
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
      </p>
      <p className="settings-section-description">
        {t('settings.data_export.excluded')}
      </p>
      <Button
        variant="secondary"
        className="personal-data-export__action"
        aria-busy={isPreparing || undefined}
        aria-disabled={isPreparing || undefined}
        aria-describedby={showError ? ERROR_ID : undefined}
        onClick={handleClick}
      >
        {isPreparing ? (
          <>
            <span aria-hidden="true">
              <Spinner />
            </span>
            {t('settings.data_export.preparing')}
          </>
        ) : (
          t('settings.data_export.action')
        )}
      </Button>
      {isPreparing && (
        <output className="sr-only">
          {t('settings.data_export.preparing_status')}
        </output>
      )}
      {showError && (
        <p role="alert" id={ERROR_ID} className="personal-data-export__error">
          {t('settings.data_export.error')}
        </p>
      )}
    </section>
  );
}
