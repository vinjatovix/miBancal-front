import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import SowingPlantBlock from '../../../../src/components/beds/layout/SowingPlantBlock';
import '../../../../src/i18n/messages/beds';

const TITLE = 'Sembrando: Tomate';

describe('SowingPlantBlock', () => {
  it('groups the day under a heading with the plant name', () => {
    render(
      <SowingPlantBlock
        plantName="Tomate"
        dayField={<input aria-label="Día de siembra" />}
      />
    );

    const block = within(screen.getByRole('group', { name: TITLE }));
    expect(block.getByRole('heading', { name: TITLE })).toBeInTheDocument();
    expect(block.getByLabelText('Día de siembra')).toBeInTheDocument();
  });

  it('shows the controls of the hole after the day', () => {
    render(
      <SowingPlantBlock
        plantName="Tomate"
        dayField={<input aria-label="Día de siembra" />}
      >
        <input aria-label="Semillas por golpe" />
      </SowingPlantBlock>
    );

    const block = within(screen.getByRole('group', { name: TITLE }));
    expect(
      block.getAllByRole('textbox').map((input) => input.ariaLabel)
    ).toEqual(['Día de siembra', 'Semillas por golpe']);
  });
});
