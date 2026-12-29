import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/journal';
import JournalDateRange from '../../../../src/pages/journal/components/JournalDateRange/JournalDateRange';
import type { DateRangeValue } from '../../../../src/pages/journal/utils/dateRange';

const TEST_TODAY = '2026-12-29';

function renderDateRange(
  range: DateRangeValue = {},
  today = TEST_TODAY,
  hasShortcut = false
) {
  const onChange = vi.fn();
  render(
    <JournalDateRange
      from={range.from}
      to={range.to}
      today={today}
      hasShortcut={hasShortcut}
      onChange={onChange}
    />
  );
  return { onChange, user: userEvent.setup() };
}

describe('JournalDateRange', () => {
  it('renders accessible labels and fieldset grouping without shortcut button by default', () => {
    renderDateRange();

    expect(screen.getByRole('group', { name: 'Fechas' })).toBeInTheDocument();
    expect(screen.getByLabelText('Desde')).toBeInTheDocument();
    expect(screen.getByLabelText('Hasta')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Últimos 7 días' })
    ).not.toBeInTheDocument();
  });

  it('renders shortcut button when hasShortcut is enabled', () => {
    renderDateRange({}, TEST_TODAY, true);

    expect(
      screen.getByRole('button', { name: 'Últimos 7 días' })
    ).toBeInTheDocument();
  });

  it('notifies valid from date change', async () => {
    const { onChange, user } = renderDateRange();

    await user.type(screen.getByLabelText('Desde'), '2026-12-01');

    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-12-01',
      to: undefined
    });
  });

  it('notifies valid to date change', async () => {
    const { onChange, user } = renderDateRange({ from: '2026-12-01' });

    await user.type(screen.getByLabelText('Hasta'), '2026-12-05');

    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-12-01',
      to: '2026-12-05'
    });
  });

  it('shows accessible error and prevents calling onChange when date range is reversed', async () => {
    const { onChange, user } = renderDateRange({ to: '2026-12-05' });

    await user.type(screen.getByLabelText('Desde'), '2026-12-20');

    const fromInput = screen.getByLabelText('Desde');
    expect(fromInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La fecha de inicio debe ser anterior o igual a la de fin.'
    );
    expect(onChange).not.toHaveBeenCalled();
  });

  it('fills both dates with the last 7 days counting today when clicking shortcut button', async () => {
    const { onChange, user } = renderDateRange({}, '2026-12-29', true);

    await user.click(screen.getByRole('button', { name: 'Últimos 7 días' }));

    expect(screen.getByLabelText('Desde')).toHaveValue('2026-12-23');
    expect(screen.getByLabelText('Hasta')).toHaveValue('2026-12-29');
    expect(onChange).toHaveBeenCalledWith({
      from: '2026-12-23',
      to: '2026-12-29'
    });
  });
});
