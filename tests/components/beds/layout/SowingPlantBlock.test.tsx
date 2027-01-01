import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import SowingPlantBlock from '../../../../src/components/beds/layout/SowingPlantBlock';
import '../../../../src/i18n/messages/beds';
import { ControlLockContext } from '../../../../src/shared/hooks/controlLock';

const TITLE = 'Colocar Tomate';

describe('SowingPlantBlock', () => {
  it('groups the day under a heading with the plant name', () => {
    render(
      <SowingPlantBlock
        plantName="Tomate"
        onChangePlant={vi.fn()}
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
        onChangePlant={vi.fn()}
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

  it.each([
    { name: 'asks for another plant once', isLocked: false, calls: 1 },
    { name: 'keeps the plant while it is locked', isLocked: true, calls: 0 }
  ])('$name', async ({ isLocked, calls }) => {
    const onChangePlant = vi.fn();
    render(
      <ControlLockContext value={isLocked}>
        <SowingPlantBlock
          plantName="Tomate"
          onChangePlant={onChangePlant}
          dayField={null}
        />
      </ControlLockContext>
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Cambiar planta' })
    );

    expect(onChangePlant).toHaveBeenCalledTimes(calls);
  });
});
