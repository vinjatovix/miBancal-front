import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../../src/i18n/messages/beds';
import LocationLayoutHeader from '../../../../../src/pages/locations/LocationLayoutPage/components/LocationLayoutHeader';

const ADD_GREENHOUSE = 'Añadir invernadero';
const NEW_BED = 'Nuevo bancal';

describe('LocationLayoutHeader', () => {
  it('offers adding a greenhouse next to creating a bed', async () => {
    const onAddGreenhouse = vi.fn();
    render(
      <LocationLayoutHeader
        locationName="Huerto"
        showNewBedButton
        onCreateBed={vi.fn()}
        addGreenhouse={{
          hasPositionChanges: false,
          isSavingPosition: false,
          onAddGreenhouse
        }}
      />
    );

    const buttons = screen.getAllByRole('button').map((b) => b.textContent);
    await userEvent.click(screen.getByRole('button', { name: ADD_GREENHOUSE }));

    expect(buttons).toEqual([ADD_GREENHOUSE, NEW_BED]);
    expect(onAddGreenhouse).toHaveBeenCalledTimes(1);
  });

  it('hides the greenhouse button when it is not offered', () => {
    render(
      <LocationLayoutHeader
        locationName="Huerto"
        showNewBedButton
        onCreateBed={vi.fn()}
      />
    );

    expect(
      screen.queryByRole('button', { name: ADD_GREENHOUSE })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: NEW_BED })).toBeInTheDocument();
  });
});
