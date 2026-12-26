import { useState } from 'react';

import { t } from '../../../../i18n/core/t';
import PersonalDataExportAction from '../PersonalDataExportSection/PersonalDataExportAction';

interface DeleteAccountExportProps {
  readonly isDisabled: boolean;
}

export default function DeleteAccountExport({
  isDisabled
}: DeleteAccountExportProps) {
  const [isExported, setIsExported] = useState(false);

  return (
    <div className="delete-account-modal__export">
      <p className="delete-account-modal__instruction">
        {t('settings.delete_account.export_notice')}
      </p>
      <PersonalDataExportAction
        isDisabled={isDisabled}
        onExportedChange={setIsExported}
      />
      <output className="delete-account-modal__exported">
        {isExported ? t('settings.data_export.success') : null}
      </output>
    </div>
  );
}
