import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import JournalTypeField, {
  type JournalTypeFieldProps
} from '../../../../src/pages/journal/components/JournalTypeField/JournalTypeField';
import type { TaskType } from '../../../../src/pages/journal/utils/taskTypes';
import { REMINDER_TYPES } from '../../../../src/types/Reminder/Reminder';

const LOCK_REASON = 'La app creó esta tarea, así que su tipo no cambia.';

function renderField(overrides: Partial<JournalTypeFieldProps<TaskType>> = {}) {
  const onChange = vi.fn();
  render(
    <JournalTypeField<TaskType>
      label="Tipo"
      placeholder="Todos"
      types={[REMINDER_TYPES.watering, REMINDER_TYPES.sowing]}
      value=""
      onChange={onChange}
      {...overrides}
    />
  );
  return {
    field: screen.getByRole('combobox', { name: 'Tipo' }),
    onChange,
    user: userEvent.setup()
  };
}

describe('JournalTypeField', () => {
  it('reports the chosen type', async () => {
    const { field, onChange, user } = renderField();

    await user.selectOptions(field, 'Riego');

    expect(onChange).toHaveBeenCalledWith(REMINDER_TYPES.watering);
  });

  it('reports no type when returning to the empty option', async () => {
    const { field, onChange, user } = renderField({
      value: REMINDER_TYPES.watering
    });

    await user.selectOptions(field, 'Todos');

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('offers the types under the titles of their groups', () => {
    const { field } = renderField();

    expect(
      within(field)
        .getAllByRole('group')
        .map((group) => group.getAttribute('label'))
    ).toEqual(['Día a día', 'Plantas']);
    expect(
      within(within(field).getByRole('group', { name: 'Día a día' })).getByRole(
        'option',
        { name: 'Riego' }
      )
    ).toBeInTheDocument();
    expect(
      within(within(field).getByRole('group', { name: 'Plantas' })).getByRole(
        'option',
        { name: 'Siembra' }
      )
    ).toBeInTheDocument();
  });

  it('explains why it is disabled', () => {
    const { field } = renderField({ disabled: true, hint: LOCK_REASON });

    expect(field).toBeDisabled();
    expect(field).toHaveAccessibleDescription(LOCK_REASON);
  });
});
