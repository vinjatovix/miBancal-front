import { useId, type JSX, type ReactNode } from 'react';

import { describedBy } from '../../utils/describedBy';
import {
  FieldError,
  FieldGroup,
  FieldHint,
  FieldLabel,
  type FieldDensity
} from './FieldParts';

interface FieldControl {
  readonly id: string;
  readonly 'aria-invalid': true | undefined;
  readonly 'aria-describedby': string | undefined;
}

export interface FieldTexts {
  readonly label: string;
  readonly labelAside?: ReactNode;
  readonly hint?: string;
  readonly error?: string;
  readonly density?: FieldDensity;
  readonly footer?: ReactNode;
}

interface FieldFrameProps extends FieldTexts {
  readonly children: (control: FieldControl) => ReactNode;
}

export default function FieldFrame({
  label,
  labelAside,
  hint,
  error,
  density,
  footer,
  children
}: FieldFrameProps): JSX.Element {
  const controlId = useId();
  const hintId = useId();
  const errorId = useId();

  return (
    <FieldGroup density={density}>
      <FieldLabel htmlFor={controlId} aside={labelAside}>
        {label}
      </FieldLabel>
      {children({
        id: controlId,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy(hint && hintId, error && errorId)
      })}
      <FieldHint id={hintId}>{hint}</FieldHint>
      <FieldError id={errorId}>{error}</FieldError>
      {footer}
    </FieldGroup>
  );
}
