import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import UnplacedCropsPanel from '../../../../src/components/beds/layout/UnplacedCropsPanel';

function renderPanel(selectDisabled?: boolean): void {
  render(
    <UnplacedCropsPanel
      groups={[
        {
          bedId: 'bed-1',
          bedName: 'Bancal 1',
          crops: [
            { id: 'c1', plantName: 'Tomate' },
            { id: 'c2', plantName: 'Albahaca' }
          ]
        }
      ]}
      selectedIds={new Set()}
      onToggle={vi.fn()}
      selectDisabled={selectDisabled}
    />
  );
}

describe('UnplacedCropsPanel lock', () => {
  it('blocks marking crops', () => {
    renderPanel(true);

    screen
      .getAllByRole('button')
      .forEach((button) => expect(button).toBeDisabled());
  });

  it('lets crops be marked by default', () => {
    renderPanel();

    screen
      .getAllByRole('button')
      .forEach((button) => expect(button).toBeEnabled());
  });
});
