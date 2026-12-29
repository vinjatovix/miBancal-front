import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import RadioField from '../../../../src/shared/components/RadioField/RadioField';

it('groups the options, marks the chosen one and reports the change', async () => {
  const onChange = vi.fn();
  render(
    <RadioField
      label="¿Dónde?"
      value="bed"
      options={[
        { value: 'bed', label: 'Todo el bancal' },
        { value: 'crop', label: 'Un cultivo' }
      ]}
      onChange={onChange}
    />
  );
  const group = within(screen.getByRole('radiogroup', { name: '¿Dónde?' }));

  expect(group.getByRole('radio', { name: 'Todo el bancal' })).toBeChecked();
  await userEvent.click(group.getByRole('radio', { name: 'Un cultivo' }));

  expect(onChange).toHaveBeenCalledExactlyOnceWith('crop');
});
