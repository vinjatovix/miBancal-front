import { t } from '../../../i18n/core/t';
import Icon from '../Icon/Icon';
import type { IconName } from '../Icon/iconPaths';
import './actionButtons.css';

export interface BaseActionButtonProps {
  readonly onClick?: () => void;
  readonly ariaLabel?: string;
  readonly label?: string;
  readonly disabled?: boolean;
  readonly iconOnly?: boolean;
  readonly size?: 'sm' | 'md';
  readonly className?: string;
}

export interface ActionButtonProps extends BaseActionButtonProps {
  readonly icon: IconName;
  readonly label: string;
  readonly variant?: 'default' | 'danger';
}

export interface DeleteButtonProps extends BaseActionButtonProps {
  readonly isDeleting?: boolean;
  readonly loadingLabel?: string;
}

export function ActionButton({
  icon,
  onClick,
  ariaLabel,
  label,
  disabled,
  iconOnly = false,
  size = 'md',
  variant = 'default',
  className = ''
}: ActionButtonProps) {
  const classes = [
    'action-btn',
    variant === 'danger' && 'action-btn--danger',
    size === 'sm' && 'action-btn--sm',
    iconOnly && 'action-btn--icon-only',
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      title={iconOnly ? (ariaLabel ?? label) : undefined}
    >
      <Icon name={icon} decorative />
      {!iconOnly && <span>{label}</span>}
    </button>
  );
}

export function EditButton({ label, ...props }: BaseActionButtonProps) {
  return (
    <ActionButton
      {...props}
      icon="edit_note"
      label={label ?? t('common.edit')}
    />
  );
}

export function DeleteButton({
  label,
  ariaLabel,
  isDeleting,
  loadingLabel,
  disabled,
  ...props
}: DeleteButtonProps) {
  const finalLabel = isDeleting
    ? (loadingLabel ?? t('common.deleting'))
    : (label ?? t('common.delete'));

  return (
    <ActionButton
      {...props}
      icon="delete"
      variant="danger"
      label={finalLabel}
      ariaLabel={isDeleting ? finalLabel : ariaLabel}
      disabled={disabled || isDeleting}
    />
  );
}
