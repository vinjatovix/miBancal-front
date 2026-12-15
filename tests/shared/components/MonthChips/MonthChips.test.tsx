import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MonthChips } from '../../../../src/shared/components/MonthChips/MonthChips';

const SHORT_NAMES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic'
];

const LONG_NAMES = [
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

describe('MonthChips', () => {
  it('announces the full month names only to assistive technology', () => {
    render(<MonthChips months={[4, 5]} hemisphere="north" />);

    for (const name of LONG_NAMES) {
      expect(screen.getByText(name)).toHaveClass('sr-only');
    }
  });

  it('hides the abbreviations from assistive technology', () => {
    render(<MonthChips months={[4, 5]} hemisphere="north" />);

    for (const name of SHORT_NAMES) {
      expect(screen.getByText(name)).toHaveAttribute('aria-hidden', 'true');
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

  it('ignores a month out of range', () => {
    const { container } = render(
      <MonthChips months={[13]} hemisphere="north" />
    );

    expect(container.querySelectorAll('.month-chip--active')).toHaveLength(0);
  });
});
