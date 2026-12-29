import type { JSX, ReactNode } from 'react';

import './field.css';

export type FieldDensity = 'default' | 'compact';

export interface FieldGroupProps {
  readonly density?: FieldDensity;
  readonly children: ReactNode;
}

export function FieldGroup({
  density = 'default',
  children
}: FieldGroupProps): JSX.Element {
  return <div className={`app-field app-field--${density}`}>{children}</div>;
}

export interface FieldLabelProps {
  readonly htmlFor: string;
  readonly aside?: ReactNode;
  readonly children: ReactNode;
}

export function FieldLabel({
  htmlFor,
  aside,
  children
}: FieldLabelProps): JSX.Element {
  const label = (
    <label htmlFor={htmlFor} className="app-field__label">
      {children}
    </label>
  );
  if (!aside) return label;
  return (
    <div className="app-field__label-row">
      {label}
      {aside}
    </div>
  );
}

export interface FieldMessageProps {
  readonly id: string;
  readonly children?: ReactNode;
}

export function FieldHint({
  id,
  children
}: FieldMessageProps): JSX.Element | null {
  if (!children) return null;
  return (
    <p id={id} className="app-field__hint">
      {children}
    </p>
  );
}

export function FieldError({
  id,
  children
}: FieldMessageProps): JSX.Element | null {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="app-field__error">
      {children}
    </p>
  );
}
