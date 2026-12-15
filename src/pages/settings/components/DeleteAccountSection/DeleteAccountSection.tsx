import { useState } from 'react';

import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import { useDeleteAccount } from '../../hooks/useDeleteAccount';
import DeleteAccountModal from './DeleteAccountModal';
import './deleteAccountSection.css';

export default function DeleteAccountSection() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { isDeleting, deleteAccount, showError, resetError } =
    useDeleteAccount();

  function handleOpenModal() {
    setIsModalOpen(true);
  }

  function handleCloseModal() {
    setIsModalOpen(false);
  }

  return (
    <section
      className="settings-section delete-account-section"
      aria-labelledby="delete-account-heading"
    >
      <h2 id="delete-account-heading" className="settings-section-title">
        {t('settings.delete_account.section')}
      </h2>
      <p className="settings-section-description">
        {t('settings.delete_account.description')}
      </p>
      <p className="settings-section-description delete-account-section__notice">
        {t('settings.delete_account.session_notice')}
      </p>
      <Button
        variant="danger"
        className="delete-account-section__action"
        onClick={handleOpenModal}
      >
        {t('settings.delete_account.action')}
      </Button>

      <DeleteAccountModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        isDeleting={isDeleting}
        showError={showError}
        onConfirm={deleteAccount}
        onResetError={resetError}
      />
    </section>
  );
}
