import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import {
  FieldError,
  FieldGroup,
  FieldHint,
  FieldLabel
} from '../../../../src/shared/components/FieldFrame/FieldParts';

it('labels the control and leaves out the empty hint and error', () => {
  render(
    <FieldGroup>
      <FieldLabel htmlFor="reason" aside={<span>0/200</span>}>
        Motivo
      </FieldLabel>
      <input id="reason" />
      <FieldHint id="hint" />
      <FieldError id="error" />
    </FieldGroup>
  );

  expect(screen.getByLabelText('Motivo')).toBeVisible();
  expect(screen.getByText('0/200')).toBeVisible();
  expect(screen.queryByRole('paragraph')).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
