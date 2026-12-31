import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import Checkbox from '../../../../src/shared/components/Checkbox/Checkbox';

const LABEL = 'Riego automático';
const HINT = 'Varios valores';

function renderCheckbox(props: Partial<ComponentProps<typeof Checkbox>> = {}) {
  const onChange = vi.fn();
  render(
    <Checkbox
      label={LABEL}
      checked={false}
      indeterminate={false}
      disabled={false}
      onChange={onChange}
      {...props}
    />
  );
  return { box: screen.getByRole('checkbox', { name: LABEL }), onChange };
}

function AlwaysIntermediate() {
  const [clicks, setClicks] = useState(0);
  return (
    <Checkbox
      label={LABEL}
      checked={false}
      indeterminate
      hint={`${clicks}`}
      disabled={false}
      onChange={() => setClicks(clicks + 1)}
    />
  );
}

function ThreeStates() {
  const [value, setValue] = useState<boolean | undefined>(undefined);
  return (
    <Checkbox
      label={LABEL}
      checked={value ?? false}
      indeterminate={value === undefined}
      disabled={false}
      onChange={(isChecked) =>
        setValue(value === false ? undefined : isChecked)
      }
    />
  );
}

describe('Checkbox', () => {
  it.each([true, false])(
    'shows the state %s and reports the opposite one from its label',
    async (checked) => {
      const { box, onChange } = renderCheckbox({ checked });
      expect(box).toHaveProperty('checked', checked);
      expect(box).not.toBePartiallyChecked();
      expect(box).not.toHaveAttribute('aria-describedby');

      await userEvent.click(screen.getByText(LABEL));

      expect(onChange).toHaveBeenCalledExactlyOnceWith(!checked);
    }
  );

  it('describes the box with its hint', () => {
    expect(renderCheckbox({ hint: HINT }).box).toHaveAccessibleDescription(
      HINT
    );
  });

  it('cannot be changed while it is blocked', async () => {
    const { box, onChange } = renderCheckbox({ disabled: true });
    expect(box).toBeDisabled();

    await userEvent.click(box);

    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ['checked', { checked: true }],
    ['unchecked', { checked: false }],
    ['intermediate', { indeterminate: true }]
  ])(
    'takes the focus and keeps its state while it is read-only: %s',
    async (_name, state) => {
      const { box, onChange } = renderCheckbox({ ...state, readOnly: true });
      const { checked, indeterminate } = box as HTMLInputElement;

      await userEvent.click(box);

      expect(box).toHaveFocus();
      expect(box).toHaveAttribute('aria-disabled', 'true');
      expect(box).toMatchObject({ checked, indeterminate });
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('stays in the intermediate state when the click does not change it', async () => {
    render(<AlwaysIntermediate />);
    const box = screen.getByRole('checkbox', { name: LABEL });

    await userEvent.click(box);

    expect(box).toHaveAccessibleDescription('1');
    expect(box).toBePartiallyChecked();
  });

  it('goes through the intermediate state and comes back to it', async () => {
    render(<ThreeStates />);
    const box = screen.getByRole('checkbox', { name: LABEL });
    expect(box).toBePartiallyChecked();

    await userEvent.click(box);
    expect(box).toBeChecked();
    expect(box).not.toBePartiallyChecked();

    await userEvent.click(box);
    expect(box).not.toBeChecked();
    expect(box).not.toBePartiallyChecked();

    await userEvent.click(box);
    expect(box).toBePartiallyChecked();
  });
});
