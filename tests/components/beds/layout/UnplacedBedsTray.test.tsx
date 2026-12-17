import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import UnplacedBedsTray from '../../../../src/components/beds/layout/UnplacedBedsTray';
import {
  buildUnplacedBed,
  buildUnplacedBed as makeBed
} from '../../../fixtures/locations/buildLocationLayout';

const GREENHOUSE = {
  id: 'gh-1',
  name: 'Invernadero norte',
  width: 600,
  height: 300
};

const BEDS = [
  makeBed({ id: 'bed-1', name: 'Vivero' }),
  buildUnplacedBed({ id: 'bed-2', name: 'Semillero' })
];

describe('UnplacedBedsTray', () => {
  it('renders a labelled list separated from the canvas', () => {
    render(<UnplacedBedsTray beds={BEDS} mode="read" />);

    const region = screen.getByRole('region', {
      name: 'Elementos sin colocar'
    });
    expect(region).toBeInTheDocument();
    expect(screen.getByText('Vivero')).toBeInTheDocument();
    expect(screen.getByText('Semillero')).toBeInTheDocument();
  });

  it('shows an empty message when there are no unplaced beds', () => {
    render(<UnplacedBedsTray beds={[]} mode="read" />);

    expect(
      screen.getByText('No hay elementos sin colocar.')
    ).toBeInTheDocument();
  });

  it('invokes onPlace in position mode', async () => {
    const onPlace = vi.fn();
    const user = userEvent.setup();

    render(<UnplacedBedsTray beds={BEDS} mode="position" onPlace={onPlace} />);

    await user.click(
      screen.getByRole('button', {
        name: 'Colocar el bancal Vivero en el plano'
      })
    );

    expect(onPlace).toHaveBeenCalledWith('bed-1');
  });

  it('lists unplaced greenhouses after the beds with a visible label and size', () => {
    render(
      <UnplacedBedsTray
        beds={BEDS}
        unplacedGreenhouses={[GREENHOUSE]}
        mode="read"
      />
    );

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    const last = items[2];
    expect(last).toHaveTextContent('Invernadero norte');
    expect(last).toHaveTextContent('Invernadero');
    expect(last).toHaveTextContent('600 cm × 300 cm');
  });

  it('hides the empty message when only a greenhouse is unplaced', () => {
    render(
      <UnplacedBedsTray
        beds={[]}
        unplacedGreenhouses={[GREENHOUSE]}
        mode="read"
      />
    );

    expect(screen.queryByText('No hay elementos sin colocar.')).toBeNull();
    expect(screen.getByText('Invernadero norte')).toBeInTheDocument();
  });

  it('does not render place actions in read mode', () => {
    render(<UnplacedBedsTray beds={BEDS} mode="read" />);

    expect(
      screen.queryByRole('button', { name: /Colocar el bancal/ })
    ).toBeNull();
  });

  it('places an unplaced greenhouse from its own button in position mode', async () => {
    const user = userEvent.setup();
    const onPlaceGreenhouse = vi.fn();
    render(
      <UnplacedBedsTray
        beds={[]}
        unplacedGreenhouses={[GREENHOUSE]}
        mode="position"
        onPlaceGreenhouse={onPlaceGreenhouse}
      />
    );

    await user.click(
      screen.getByRole('button', {
        name: 'Colocar el invernadero Invernadero norte'
      })
    );

    expect(onPlaceGreenhouse).toHaveBeenCalledExactlyOnceWith('gh-1');
  });

  it('offers no greenhouse button in read mode', () => {
    render(
      <UnplacedBedsTray
        beds={[]}
        unplacedGreenhouses={[GREENHOUSE]}
        mode="read"
        onPlaceGreenhouse={vi.fn()}
      />
    );

    expect(
      screen.queryByRole('button', { name: /Colocar el invernadero/ })
    ).toBeNull();
  });

  it('marks only the selected unplaced bed as current', () => {
    render(<UnplacedBedsTray beds={BEDS} mode="read" selectedId="bed-2" />);

    const current = screen.getAllByRole('listitem', { current: true });

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent('Semillero');
  });

  it('marks no item as current without a selection', () => {
    render(<UnplacedBedsTray beds={BEDS} mode="position" />);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryAllByRole('listitem', { current: true })).toHaveLength(
      0
    );
  });
});
