import React from 'react';
import { t } from '../../../i18n/core/t';
import { useToast } from '../../toast/useToast';
import { ToastItemView } from './ToastItemView';
import './toast.css';

export interface ToastContainerProps {
  readonly className?: string;
  readonly visualOnly?: boolean;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  className,
  visualOnly
}) => {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) {
    return null;
  }

  const containerClassName = className
    ? `toast-container ${className}`
    : 'toast-container';

  return (
    <section
      className={containerClassName}
      aria-label={t('toast.region_label')}
      aria-hidden={visualOnly ? 'true' : undefined}
      aria-live={visualOnly ? undefined : 'polite'}
    >
      {toasts.map((toast) => (
        <ToastItemView key={toast.id} toast={toast} onDismiss={dismissToast} />
      ))}
    </section>
  );
};
