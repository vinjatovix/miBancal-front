import {
  useEffect,
  useId,
  useRef,
  type JSX,
  type ReactNode,
  type SubmitEvent
} from 'react';

import Button from '../Button/Button';
import Modal from '../Modal/Modal';

import './formDialog.css';

export interface FormDialogProps {
  readonly title: string;
  readonly submitText: string;
  readonly cancelText: string;
  readonly isSaving: boolean;
  readonly isSubmitDisabled?: boolean;
  readonly errorFocusRequest: number;
  readonly onSubmit: () => void;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export default function FormDialog({
  title,
  submitText,
  cancelText,
  isSaving,
  isSubmitDisabled = false,
  errorFocusRequest,
  onSubmit,
  onClose,
  children
}: FormDialogProps): JSX.Element {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (errorFocusRequest === 0) return;
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [errorFocusRequest]);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitDisabled) return;
    onSubmit();
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      preventClose={isSaving}
      className="form-dialog"
      overlayClassName="form-dialog__overlay"
      title={title}
      footer={
        <>
          <Button variant="neutral" onClick={onClose} disabled={isSaving}>
            {cancelText}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSaving || isSubmitDisabled}
            aria-busy={isSaving || undefined}
          >
            {submitText}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        ref={formRef}
        className="form-dialog__form"
        noValidate
        onSubmit={submit}
      >
        {children}
      </form>
    </Modal>
  );
}
