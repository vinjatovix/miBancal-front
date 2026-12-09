import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import AgendaFilters from '../../../../src/pages/reminders/components/AgendaFilters/AgendaFilters';
import type { AgendaFilters as AgendaFilterValues } from '../../../../src/pages/reminders/utils/agendaFilters';
import type { BedOption } from '../../../../src/pages/reminders/utils/gardenLookup';
import {
  REMINDER_BED_ID,
  REMINDER_OTHER_BED_ID
} from '../../../fixtures/reminders/buildReminder';

const BEDS: readonly BedOption[] = [
  { id: REMINDER_OTHER_BED_ID, name: 'Bancal Alto', locationName: 'Azotea' },
  { id: REMINDER_BED_ID, name: 'Bancal Sur' }
];

function renderFilters(
  filters: AgendaFilterValues = { status: 'pending' },
  activeFilterCount = 0
) {
  const onChange = vi.fn();
  const onClear = vi.fn();
  render(
    <AgendaFilters
      filters={filters}
      beds={BEDS}
      activeFilterCount={activeFilterCount}
      onChange={onChange}
      onClear={onClear}
    />
  );
  return { onChange, onClear, user: userEvent.setup() };
}

describe('AgendaFilters', () => {
  it('changes the status', async () => {
    const { onChange, user } = renderFilters();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Estado' }),
      'completed'
    );

    expect(onChange).toHaveBeenCalledWith({ status: 'completed' });
  });

  it('changes the task type filter', async () => {
    const { onChange, user } = renderFilters();

    await user.selectOptions(screen.getByLabelText('Tipo de tarea'), 'Riego');

    expect(onChange).toHaveBeenCalledWith({
      status: 'pending',
      type: 'watering'
    });
  });

  it('resets the task type filter when selecting all types', async () => {
    const { onChange, user } = renderFilters({
      status: 'pending',
      type: 'watering'
    });

    await user.selectOptions(screen.getByLabelText('Tipo de tarea'), 'Todos');

    expect(onChange).toHaveBeenCalledWith({
      status: 'pending',
      type: undefined
    });
  });

  it('names each bed with its location', async () => {
    const { onChange, user } = renderFilters();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      'Bancal Alto · Azotea'
    );

    expect(onChange).toHaveBeenCalledWith({
      status: 'pending',
      bedId: REMINDER_OTHER_BED_ID
    });
    expect(
      screen.getByRole('option', { name: 'Bancal Sur' })
    ).toBeInTheDocument();
  });

  it('applies a valid date range', async () => {
    const { onChange, user } = renderFilters();

    await user.type(screen.getByLabelText('Desde'), '2026-12-01');

    expect(onChange).toHaveBeenLastCalledWith({
      status: 'pending',
      from: '2026-12-01',
      to: undefined
    });
  });

  it('shows an error next to the field and does not apply a reversed range', async () => {
    const { onChange, user } = renderFilters({
      status: 'pending',
      to: '2026-12-05'
    });

    await user.type(screen.getByLabelText('Desde'), '2026-12-20');

    const from = screen.getByLabelText('Desde');
    expect(from).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La fecha de inicio debe ser anterior o igual a la de fin.'
    );
    expect(from).toHaveAccessibleDescription(
      'La fecha de inicio debe ser anterior o igual a la de fin.'
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it('offers «Quitar filtros» only with active filters', async () => {
    const { onClear, user } = renderFilters(
      { status: 'all', type: 'watering' },
      2
    );

    await user.click(screen.getByRole('button', { name: 'Quitar filtros' }));

    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('hides «Quitar filtros» without active filters', () => {
    renderFilters();

    expect(
      screen.queryByRole('button', { name: 'Quitar filtros' })
    ).not.toBeInTheDocument();
  });

  it('toggles the panel with the active count', async () => {
    const { user } = renderFilters({ status: 'all', type: 'watering' }, 2);

    const toggle = screen.getByRole('button', { name: 'Filtros (2)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls');

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('groups the controls with accessible names', () => {
    renderFilters();

    expect(screen.getByRole('region', { name: 'Filtros' })).toBeInTheDocument();
    for (const name of ['Estado', 'Tipo', 'Bancal', 'Fechas']) {
      expect(screen.getByRole('group', { name })).toBeInTheDocument();
    }
  });
});
