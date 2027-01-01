import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import TextField from '../../../../src/shared/components/TextField/TextField';

const LABEL = 'Día';
const HINT = 'Elige hoy o un día anterior';
const ERROR = 'Elige un día';

function renderField(texts: { hint?: string; error?: string } = {}) {
  const onChange = vi.fn();
  render(
    <TextField
      label={LABEL}
      type="date"
      value="2026-12-04"
      onChange={onChange}
      {...texts}
    />
  );
  return { input: screen.getByLabelText(LABEL), onChange };
}

describe('TextField', () => {
  it('shows a labelled date input with its value and no limits', () => {
    const { input } = renderField();

    expect(input).toHaveAttribute('type', 'date');
    expect(input).toHaveValue('2026-12-04');
    expect(input).not.toHaveAttribute('max');
    expect(input).not.toHaveAttribute('min');
  });

  it('limits the first day that can be chosen', () => {
    render(
      <TextField
        label={LABEL}
        type="date"
        value="2026-12-04"
        min="2026-12-01"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText(LABEL)).toHaveAttribute('min', '2026-12-01');
  });

  it.each(['2026-12-05', ''])('reports the new value "%s"', (value) => {
    const { input, onChange } = renderField();

    fireEvent.change(input, { target: { value } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith(value);
  });

  it('shows a labelled text input that does not cut the text', () => {
    const onChange = vi.fn();
    const longText = 'a'.repeat(101);
    render(
      <TextField
        label={LABEL}
        type="text"
        value={longText}
        onChange={onChange}
      />
    );
    const input = screen.getByRole('textbox', { name: LABEL });

    expect(input).toHaveValue(longText);
    fireEvent.change(input, { target: { value: `${longText}b` } });

    expect(onChange).toHaveBeenCalledExactlyOnceWith(`${longText}b`);
  });

  it('has no description nor invalid mark without hint and error', () => {
    const { input } = renderField();

    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('describes the input with its hint', () => {
    const { input } = renderField({ hint: HINT });

    expect(input).toHaveAccessibleDescription(HINT);
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('announces the error and describes the invalid input with it', () => {
    const { input } = renderField({ error: ERROR });

    expect(screen.getByRole('alert')).toHaveTextContent(ERROR);
    expect(input).toHaveAccessibleDescription(ERROR);
    expect(input).toBeInvalid();
  });

  it('describes the input with the hint and the error together', () => {
    const { input } = renderField({ hint: HINT, error: ERROR });

    expect(input).toHaveAccessibleDescription(`${HINT} ${ERROR}`);
  });

  it('blocks the input', () => {
    render(
      <TextField
        label={LABEL}
        type="date"
        value=""
        onChange={vi.fn()}
        disabled
      />
    );

    expect(screen.getByLabelText(LABEL)).toBeDisabled();
  });

  it('can be focused but not changed while it is read-only', async () => {
    const onChange = vi.fn();
    render(
      <TextField
        label={LABEL}
        type="text"
        value="Raf"
        onChange={onChange}
        readOnly
      />
    );
    const input = screen.getByLabelText(LABEL);

    await userEvent.type(input, 'x{Backspace}');

    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('readonly');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('gives access to the input to move the focus', () => {
    const ref = createRef<HTMLInputElement>();
    render(
      <TextField
        ref={ref}
        label={LABEL}
        type="date"
        value=""
        onChange={vi.fn()}
      />
    );

    act(() => ref.current?.focus());

    expect(screen.getByLabelText(LABEL)).toHaveFocus();
  });
});
