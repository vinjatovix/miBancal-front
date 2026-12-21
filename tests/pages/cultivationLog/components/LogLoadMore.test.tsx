import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogLoadMore, {
  type LogLoadMoreProps
} from '../../../../src/pages/cultivationLog/components/LogLoadMore/LogLoadMore';

function renderLoadMore(overrides: Partial<LogLoadMoreProps> = {}) {
  const onLoadMore = vi.fn();
  render(
    <LogLoadMore
      hasNextPage
      isLoading={false}
      hasFailed={false}
      announcement=""
      onLoadMore={onLoadMore}
      {...overrides}
    />
  );
  return onLoadMore;
}

describe('LogLoadMore', () => {
  it('hides the button without more pages', () => {
    renderLoadMore({ hasNextPage: false });

    expect(
      screen.queryByRole('button', { name: 'Cargar más' })
    ).not.toBeInTheDocument();
  });

  it('loads more on click', async () => {
    const onLoadMore = renderLoadMore();

    await userEvent.click(screen.getByRole('button', { name: 'Cargar más' }));

    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('disables the button while it loads', () => {
    renderLoadMore({ isLoading: true });

    expect(screen.getByRole('button', { name: 'Cargar más' })).toBeDisabled();
  });

  it('announces the new entries politely', () => {
    renderLoadMore({ announcement: '25 labores más' });

    expect(screen.getByText('25 labores más')).toHaveAttribute(
      'aria-live',
      'polite'
    );
  });

  it('hides the failure while it retries the page', () => {
    renderLoadMore({ hasFailed: true, isLoading: true });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cargar más' })).toBeDisabled();
  });

  it('offers to retry a failed page', async () => {
    const onLoadMore = renderLoadMore({ hasFailed: true });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No hemos podido cargar más labores.'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});
