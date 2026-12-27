import { useId } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';
import { usePersonalDataExport } from '../../hooks/usePersonalDataExport';
import './personalDataExportSection.css';

interface PersonalDataExportActionProps {
  readonly isDisabled?: boolean;
  readonly onExportedChange: (isExported: boolean) => void;
}

export default function PersonalDataExportAction({
  isDisabled = false,
  onExportedChange
}: PersonalDataExportActionProps) {
  const { isPreparing, requestExport, showError } = usePersonalDataExport();
  const errorId = useId();

  function handleClick() {
    if (isPreparing) return;
    onExportedChange(false);
    requestExport({ onSuccess: () => onExportedChange(true) });
  }

  return (
    <>
      <Button
        variant="secondary"
        className="personal-data-export__action"
        disabled={isDisabled}
        aria-busy={isPreparing || undefined}
        aria-disabled={isPreparing || undefined}
        aria-describedby={showError ? errorId : undefined}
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
        <p role="alert" id={errorId} className="personal-data-export__error">
          {t('settings.data_export.error')}
        </p>
      )}
    </>
  );
}
