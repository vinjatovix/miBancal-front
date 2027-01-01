import { useCallback, useEffect, useId, useRef, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/layoutSaving';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';

interface SavingLeavePromptProps {
  readonly isSaving: boolean;
  readonly proceed: () => void;
  readonly reset: () => void;
}

export default function SavingLeavePrompt({
  isSaving,
  proceed,
  reset
}: SavingLeavePromptProps): JSX.Element {
  const messageId = useId();
  const isAnsweredRef = useRef(false);

  const leave = useCallback(() => {
    if (isAnsweredRef.current) return;
    isAnsweredRef.current = true;
    proceed();
  }, [proceed]);

  const wait = () => {
    if (isAnsweredRef.current) return;
    isAnsweredRef.current = true;
    reset();
  };

  useEffect(() => {
    if (!isSaving) leave();
  }, [isSaving, leave]);

  return (
    <Modal
      isOpen={isSaving}
      onClose={wait}
      title={t('layoutSaving.leave.title')}
      icon="warning"
      variant="warning"
      role="alertdialog"
      showCloseButton={false}
      ariaDescribedBy={messageId}
      footer={
        <>
          <Button variant="primary" onClick={wait}>
            {t('layoutSaving.leave.wait')}
          </Button>
          <Button variant="secondary" onClick={leave}>
            {t('layoutSaving.leave.leave')}
          </Button>
        </>
      }
    >
      <p id={messageId}>{t('layoutSaving.leave.message')}</p>
    </Modal>
  );
}
