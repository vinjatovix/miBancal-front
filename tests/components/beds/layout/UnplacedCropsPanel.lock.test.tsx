import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import UnplacedCropsPanel from '../../../../src/components/beds/layout/UnplacedCropsPanel';
import { buildLayoutCrop } from '../../../fixtures/locations/buildLocationLayout';

function renderPanel(selectDisabled?: boolean): void {
  const { id, growthStatus } = buildLayoutCrop();
  render(
    <UnplacedCropsPanel
      groups={[
        {
          bedId: 'bed-1',
          bedName: 'Bancal 1',
          crops: [{ id, plantName: 'Tomate', status: growthStatus }]
        }
      ]}
      selectedIds={new Set()}
      onSelect={vi.fn()}
      onPlace={vi.fn()}
      selectDisabled={selectDisabled}
    />
  );
}

describe('UnplacedCropsPanel lock', () => {
  it('blocks selecting a crop without blocking its placement', () => {
    renderPanel(true);

    expect(screen.getByRole('button', { name: /^Seleccionar/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Colocar/ })).toBeEnabled();
  });

  it('lets a crop be selected by default', () => {
    renderPanel();

    expect(screen.getByRole('button', { name: /^Seleccionar/ })).toBeEnabled();
  });
});
