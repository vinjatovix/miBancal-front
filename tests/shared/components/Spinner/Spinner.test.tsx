import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Spinner } from '../../../../src/shared/components/Spinner/Spinner';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Spinner', () => {
  it('stays hidden while the wait is shorter than 400 ms', () => {
    render(<Spinner />);

    act(() => {
      vi.advanceTimersByTime(399);
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('appears with its accessible label once the wait reaches 400 ms', () => {
    render(<Spinner labelKey="bed.layout.data_loading" />);

    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'Cargando cultivos y asociaciones...'
    );
  });
});
