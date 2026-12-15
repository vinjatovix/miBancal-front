import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import AgendaLoadMore from '../../../../src/pages/reminders/components/AgendaLoadMore/AgendaLoadMore';

function renderLoadMore(
  props: Partial<{
    hasNextPage: boolean;
    isLoading: boolean;
    announcement: string;
  }> = {}
) {
  const onLoadMore = vi.fn();
  render(
    <AgendaLoadMore
      hasNextPage={props.hasNextPage ?? true}
      isLoading={props.isLoading ?? false}
      announcement={props.announcement ?? ''}
      onLoadMore={onLoadMore}
    />
  );
  return { onLoadMore };
}

describe('AgendaLoadMore', () => {
  it('loads more reminders on click', async () => {
    const { onLoadMore } = renderLoadMore();

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Cargar más recordatorios' }));

    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('is disabled while the next page loads', () => {
    renderLoadMore({ isLoading: true });

    expect(
      screen.getByRole('button', { name: 'Cargar más recordatorios' })
    ).toBeDisabled();
  });

  it('is hidden when there are no more pages', () => {
    renderLoadMore({ hasNextPage: false });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('announces how many reminders were added', () => {
    renderLoadMore({ announcement: 'Se han añadido 20 recordatorios.' });

    const region = screen.getByText('Se han añadido 20 recordatorios.');
    expect(region).toHaveAttribute('aria-live', 'polite');
  });
});
