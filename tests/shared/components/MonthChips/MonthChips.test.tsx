import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MonthChips } from '../../../../src/shared/components/MonthChips/MonthChips';

describe('MonthChips', () => {
  it('renders all twelve month chips with accessible labels', () => {
    render(<MonthChips months={[4, 5]} hemisphere="north" />);

    const months = [
      'enero',
      'febrero',
      'marzo',
      'abril',
      'mayo',
      'junio',
      'julio',
      'agosto',
      'septiembre',
      'octubre',
      'noviembre',
      'diciembre'
    ];

    for (const name of months) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });

  it.each([
    ['north', 'mayo'],
    ['south', 'noviembre']
  ] as const)(
    'marks active month for hemisphere %s',
    (hemisphere, expectedMonth) => {
      const { container } = render(
        <MonthChips months={[5]} hemisphere={hemisphere} />
      );

      const activeChips = container.querySelectorAll('.month-chip--active');

      expect(activeChips).toHaveLength(1);
      expect(activeChips[0]?.textContent).toContain(expectedMonth);
    }
  );

  it('handles multiple active months across seasons', () => {
    const { container } = render(
      <MonthChips months={[1, 12]} hemisphere="north" />
    );

    const activeChips = container.querySelectorAll('.month-chip--active');

    expect(activeChips).toHaveLength(2);
    expect(activeChips[0]?.textContent).toContain('enero');
    expect(activeChips[1]?.textContent).toContain('diciembre');
  });
});
