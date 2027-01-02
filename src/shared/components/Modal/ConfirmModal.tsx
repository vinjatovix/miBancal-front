import { useId, type ReactNode } from 'react';

import { t } from '../../../i18n/core/t';
import Icon from '../Icon/Icon';
import type { IconName } from '../Icon/iconPaths';
import Modal, { type ModalVariant } from './Modal';

import './confirmModal.css';

export interface ConfirmAlternative {
  readonly text: string;
  readonly onConfirm: () => void;
}

export interface ConfirmModalProps {
  readonly isOpen: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
  readonly alternative?: ConfirmAlternative;
  readonly title: ReactNode;
  readonly subtitle?: ReactNode;
  readonly prompt?: ReactNode;
  readonly confirmText?: string;
  readonly cancelText?: string;
  readonly confirmIcon?: IconName;
  readonly variant?: ModalVariant;
  readonly icon?: IconName;
  readonly isLoading?: boolean;
  readonly isConfirmDisabled?: boolean;
  readonly loadingText?: string;
  readonly warningText?: string;
  readonly describedByWarning?: boolean;
  readonly children?: ReactNode;
  readonly role?: 'dialog' | 'alertdialog';
  readonly maxWidth?: string;
  readonly className?: string;
}

function resolveVariantIcon(variant: ModalVariant): IconName | undefined {
  if (variant === 'danger') {
    return 'delete';
  }
  if (variant === 'warning') {
    return 'warning';
  }
  return undefined;
}

function resolveLoadingConfirmText(
  loadingText: string | undefined,
  variant: ModalVariant
): string {
  if (loadingText) {
    return loadingText;
  }
  if (variant === 'danger') {
    return t('common.deleting');
  }
  return t('common.saving');
}

export function ConfirmModal({
  isOpen,
  onConfirm,
  onCancel,
  alternative,
  title,
  subtitle,
  prompt,
  confirmText,
  cancelText,
  confirmIcon,
  variant = 'default',
  icon,
  isLoading = false,
  isConfirmDisabled = false,
  loadingText,
  warningText,
  describedByWarning = false,
  children,
  role = 'dialog',
  maxWidth,
  className
}: ConfirmModalProps) {
  const warningId = useId();
  const resolvedIcon = icon ?? resolveVariantIcon(variant);

  const resolvedConfirmText = isLoading
    ? resolveLoadingConfirmText(loadingText, variant)
    : (confirmText ?? t('common.modal.confirm'));

  const resolvedCancelText = cancelText ?? t('common.cancel');

  const footer = (
    <div className="confirm-modal-actions">
      <button
        type="button"
        className="modal-btn modal-btn--cancel"
        onClick={onCancel}
        disabled={isLoading}
      >
        {resolvedCancelText}
      </button>
      {alternative && (
        <button
          type="button"
          className={`modal-btn modal-btn--confirm modal-btn--${variant}`}
          onClick={alternative.onConfirm}
          disabled={isLoading}
        >
          {alternative.text}
        </button>
      )}
      <button
        type="button"
        className={`modal-btn modal-btn--confirm modal-btn--${variant}`}
        onClick={onConfirm}
        disabled={isLoading || isConfirmDisabled}
      >
        {confirmIcon && <Icon name={confirmIcon} decorative />}
        <span>{resolvedConfirmText}</span>
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={isLoading ? () => {} : onCancel}
      title={title}
      subtitle={subtitle}
      icon={resolvedIcon}
      variant={variant}
      footer={footer}
      preventClose={isLoading}
      role={role}
      maxWidth={maxWidth}
      className={className}
      ariaDescribedBy={
        describedByWarning && warningText ? warningId : undefined
      }
    >
      <div className="confirm-modal-body">
        {prompt && <p className="confirm-modal-prompt">{prompt}</p>}

        {warningText && (
          <div
            className={`confirm-modal-warning ${
              variant === 'danger' ? 'confirm-modal-warning--danger' : ''
            }`}
          >
            <div className="confirm-modal-warning-icon">
              <Icon name="warning" decorative />
            </div>
            <p id={warningId} className="confirm-modal-warning-text">
              {warningText}
            </p>
          </div>
        )}

        {children}
      </div>
    </Modal>
  );
}
