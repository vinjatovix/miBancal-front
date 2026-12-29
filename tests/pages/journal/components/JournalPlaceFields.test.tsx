import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import JournalPlaceFields from '../../../../src/pages/journal/components/JournalPlaceFields/JournalPlaceFields';

describe('JournalPlaceFields', () => {
  it('renders bed select field and handles change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <JournalPlaceFields
        bed={{
          label: 'Bancal',
          value: '',
          options: [{ value: 'bed-1', label: 'Bancal norte' }],
          placeholder: 'Elige un bancal',
          onChange
        }}
      />
    );

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      'bed-1'
    );

    expect(onChange).toHaveBeenCalledWith('bed-1');
  });

  it('renders notice when no crops are available and executes action', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <JournalPlaceFields
        bed={{
          label: 'Bancal',
          value: 'bed-1',
          options: [{ value: 'bed-1', label: 'Bancal norte' }],
          onChange: vi.fn()
        }}
        noCropsNotice={{
          show: true,
          text: 'No hay cultivos en este bancal',
          actionLabel: 'Anotar para el bancal',
          onAction
        }}
      />
    );

    await user.click(
      screen.getByRole('button', { name: 'Anotar para el bancal' })
    );

    expect(onAction).toHaveBeenCalledOnce();
  });
});
