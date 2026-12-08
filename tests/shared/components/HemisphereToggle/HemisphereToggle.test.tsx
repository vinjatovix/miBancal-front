import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { HemisphereToggle } from '../../../../src/shared/components/HemisphereToggle/HemisphereToggle';

describe('HemisphereToggle', () => {
  it.each([
    ['north', 'Norte', 'Sur'],
    ['south', 'Sur', 'Norte']
  ] as const)(
    'marks %s button as active and other as inactive',
    (value, activeName, inactiveName) => {
      render(<HemisphereToggle value={value} onChange={vi.fn()} />);

      const activeButton = screen.getByRole('button', { name: activeName });
      const inactiveButton = screen.getByRole('button', { name: inactiveName });

      expect(activeButton.className).toContain(
        'hemisphere-toggle__btn--active'
      );
      expect(inactiveButton.className).not.toContain(
        'hemisphere-toggle__btn--active'
      );
    }
  );

  it.each([
    ['north', 'Sur', 'south'],
    ['south', 'Norte', 'north']
  ] as const)(
    'calls onChange with %s when clicking %s button',
    async (initialValue, buttonName, expected) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(<HemisphereToggle value={initialValue} onChange={onChange} />);

      await user.click(screen.getByRole('button', { name: buttonName }));

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(expected);
    }
  );
});
