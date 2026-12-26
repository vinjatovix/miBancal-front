import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';
import { Spinner } from '../../../../shared/components/Spinner/Spinner';
import { useIsExportInProgress } from '../../hooks/usePersonalDataExport';
import DeleteAccountExport from './DeleteAccountExport';
import { isDeleteAccountConfirmationValid } from './deleteAccountConstants';

export interface DeleteAccountModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly isDeleting: boolean;
  readonly showError: boolean;
  readonly onConfirm: () => void;
  readonly onResetError: () => void;
}

export default function DeleteAccountModal({
  isOpen,
  onClose,
  isDeleting,
  showError,
  onConfirm,
  onResetError
}: DeleteAccountModalProps) {
  const [confirmationText, setConfirmationText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const warningId = useId();
  const instructionId = useId();
  const inputId = useId();

  const isExportInProgress = useIsExportInProgress();
  const isConfirmationValid =
    isDeleteAccountConfirmationValid(confirmationText);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (isDeleting) return;
    setConfirmationText('');
    onResetError();
    onClose();
  }, [isDeleting, onClose, onResetError]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      variant="danger"
      title={t('settings.delete_account.modal_title')}
      preventClose={isDeleting}
      ariaDescribedBy={warningId}
      footer={
        <div className="delete-account-modal__actions">
          <Button
            variant="secondary"
            onClick={handleClose}
            disabled={isDeleting}
          >
            {t('settings.delete_account.cancel_button')}
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            disabled={!isConfirmationValid || isDeleting || isExportInProgress}
            aria-busy={isDeleting || undefined}
          >
            {isDeleting ? (
              <>
                <span aria-hidden="true">
                  <Spinner />
                </span>
                {t('settings.delete_account.confirm_loading')}
              </>
            ) : (
              t('settings.delete_account.confirm_button')
            )}
          </Button>
        </div>
      }
    >
      <div className="delete-account-modal__body">
        <p id={warningId} className="delete-account-modal__warning">
          {t('settings.delete_account.modal_warning')}
        </p>

        <DeleteAccountExport isDisabled={isDeleting} />

        {showError && (
          <p role="alert" className="delete-account-modal__error">
            {t('settings.delete_account.error_message')}
          </p>
        )}

        <div className="delete-account-modal__field">
          <p id={instructionId} className="delete-account-modal__instruction">
            {t('settings.delete_account.confirm_instruction')}
          </p>
          <label htmlFor={inputId} className="delete-account-modal__label">
            {t('settings.delete_account.confirm_input_label')}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            className="delete-account-modal__input"
            value={confirmationText}
            onChange={(e) => {
              if (showError) onResetError();
              setConfirmationText(e.target.value);
            }}
            placeholder={t('settings.delete_account.confirm_input_placeholder')}
            disabled={isDeleting}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
            aria-describedby={instructionId}
          />
        </div>
      </div>
    </Modal>
  );
}
