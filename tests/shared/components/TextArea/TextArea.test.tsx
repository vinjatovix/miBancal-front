import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import TextArea from '../../../../src/shared/components/TextArea/TextArea';

const LABEL = 'Observaciones';
const HINT = 'Varios valores';
const ERROR = 'El texto es demasiado largo';

function renderArea(props: Partial<ComponentProps<typeof TextArea>> = {}) {
  const onChange = vi.fn();
  render(
    <TextArea
      label={LABEL}
      value={'Primera línea\nSegunda línea'}
      onChange={onChange}
      {...props}
    />
  );
  return { area: screen.getByRole('textbox', { name: LABEL }), onChange };
}

describe('TextArea', () => {
  it('shows its label and its lines and reports the new text', () => {
    const { area, onChange } = renderArea();
    expect(area).toHaveValue('Primera línea\nSegunda línea');
    expect(area).not.toHaveAttribute('aria-describedby');
    expect(area).not.toHaveAttribute('aria-invalid');

    fireEvent.change(area, { target: { value: '' } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith('');
  });

  it('describes the area with its hint', () => {
    const { area } = renderArea({ hint: HINT });

    expect(area).toHaveAccessibleDescription(HINT);
    expect(area).toBeValid();
  });

  it('announces the error next to the hint', () => {
    const { area } = renderArea({ hint: HINT, error: ERROR });

    expect(screen.getByRole('alert')).toHaveTextContent(ERROR);
    expect(area).toHaveAccessibleDescription(`${HINT} ${ERROR}`);
    expect(area).toBeInvalid();
  });

  it('can be blocked', () => {
    expect(renderArea({ disabled: true }).area).toBeDisabled();
  });

  it('can be focused but not changed while it is read-only', async () => {
    const { area, onChange } = renderArea({ readOnly: true });

    await userEvent.type(area, 'x{Backspace}');

    expect(area).toHaveFocus();
    expect(area).toHaveAttribute('readonly');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('gives access to the area to move the focus', () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { area } = renderArea({ ref });

    act(() => ref.current?.focus());

    expect(area).toHaveFocus();
  });
});
