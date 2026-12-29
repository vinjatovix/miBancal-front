import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import LoadErrorNotice from '../../../../src/shared/components/Notice/LoadErrorNotice';

const TEXT = 'No hemos podido cargar los productos.';

describe('LoadErrorNotice', () => {
  it('shows nothing while there is no error', () => {
    const { container } = render(
      <LoadErrorNotice error={undefined} text={TEXT} onRetry={vi.fn()} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('says what failed and lets the person retry', async () => {
    const onRetry = vi.fn();
    render(<LoadErrorNotice error text={TEXT} onRetry={onRetry} />);

    expect(screen.getByText(TEXT)).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('announces the failure when asked and offers no button without a retry', () => {
    render(<LoadErrorNotice error text={TEXT} isAlert />);

    expect(screen.getByRole('alert')).toHaveTextContent(TEXT);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
