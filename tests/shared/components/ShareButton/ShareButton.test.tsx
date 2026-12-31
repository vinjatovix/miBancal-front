import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { ShareButton } from '../../../../src/shared/components/ShareButton/ShareButton';
import { createDeferred } from '../../../test-utils/createDeferred';
import {
  removeShareAndClipboard,
  stubNativeShare
} from '../../../test-utils/stubShareAndClipboard';

describe('ShareButton', () => {
  afterEach(removeShareAndClipboard);

  it('names the record and shows a short text', () => {
    render(<ShareButton name="Zinnia" path="/plants/zinnia" />);

    expect(
      screen.getByRole('button', { name: 'Compartir Zinnia' })
    ).toHaveTextContent('Compartir');
  });

  it('is disabled while the native menu is open', async () => {
    const user = userEvent.setup();
    const menu = createDeferred<void>();
    stubNativeShare().mockReturnValue(menu.promise);
    render(<ShareButton name="Zinnia" path="/plants/zinnia" />);
    const button = screen.getByRole('button', { name: 'Compartir Zinnia' });

    await user.click(button);

    expect(button).toBeDisabled();
    menu.resolve();
    await waitFor(() => expect(button).toBeEnabled());
  });
});
