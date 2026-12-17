import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedTypeChoiceField from '../../../../src/components/beds/BedForm/BedTypeChoiceField';

describe('BedTypeChoiceField', () => {
  it('checks the raised option inside a labelled radio group', () => {
    render(
      <BedTypeChoiceField
        idPrefix="bed"
        value="raised_bed"
        onChange={vi.fn()}
      />
    );

    const group = screen.getByRole('radiogroup', { name: 'Tipo de bancal' });

    expect(within(group).getByRole('radio', { name: 'Elevado' })).toBeChecked();
    expect(
      within(group).getByRole('radio', { name: 'En suelo' })
    ).not.toBeChecked();
  });

  it('reports the in-ground type once when it is chosen', async () => {
    const onChange = vi.fn();
    render(
      <BedTypeChoiceField
        idPrefix="bed"
        value="raised_bed"
        onChange={onChange}
      />
    );

    await userEvent
      .setup()
      .click(screen.getByRole('radio', { name: 'En suelo' }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('in_ground');
  });
});
