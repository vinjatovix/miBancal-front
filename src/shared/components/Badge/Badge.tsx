import type React from 'react';

import Icon from '../Icon/Icon';
import type { IconName } from '../Icon/iconPaths';
import './Badge.css';

export type BadgeVariant =
  | 'default'
  | 'family'
  | 'scientific'
  | 'alias'
  | 'unavailable'
  | 'deleted'
  | 'info'
  | 'success'
  | 'warning';

interface Props {
  readonly children: React.ReactNode;
  readonly variant?: BadgeVariant;
  readonly size?: 'sm' | 'md';
  readonly icon?: IconName;
}

export default function Badge({
  children,
  variant = 'default',
  size = 'md',
  icon
}: Props) {
  return (
    <span className={`badge badge--${variant} badge--${size}`}>
      {icon && <Icon name={icon} decorative className="badge__icon" />}
      {children}
    </span>
  );
}
