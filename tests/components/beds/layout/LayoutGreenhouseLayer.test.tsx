import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import LayoutGreenhouseLayer from '../../../../src/components/beds/layout/LayoutGreenhouseLayer';
import type { ResolvedGreenhouse } from '../../../../src/components/beds/layout/utils/layoutTypes';

const GREENHOUSES: readonly ResolvedGreenhouse[] = [
  {
    id: 'gh-1',
    name: 'Norte',
    width: 600,
    height: 300,
    position: { x: 100, y: 50 },
    rotation: 90
  }
];

function renderLayer(interactive: boolean) {
  return render(
    <svg>
      <LayoutGreenhouseLayer
        greenhouses={GREENHOUSES}
        interactive={interactive}
        selectedId={null}
        conflictingIds={[]}
      />
    </svg>
  );
}

describe('LayoutGreenhouseLayer', () => {
  it('draws each placed greenhouse inside the Invernaderos layer with its accessible label', () => {
    renderLayer(false);

    const layer = screen.getByRole('graphics-object', { name: 'Invernaderos' });
    expect(
      within(layer).getByRole('button', {
        name: 'Invernadero Norte, 600 × 300 cm'
      })
    ).toBeInTheDocument();
  });

  it('draws the outline rotated around the origin corner', () => {
    const { container } = renderLayer(false);

    const interior = container.querySelector('.layout-greenhouse__interior');
    const points = (interior?.getAttribute('points') ?? '')
      .split(' ')
      .map((pair) => pair.split(',').map((value) => Math.round(Number(value))));
    expect(points).toEqual([
      [100, 50],
      [100, 650],
      [-200, 650],
      [-200, 50]
    ]);
  });

  it('keeps the read layer inert', () => {
    const { container } = renderLayer(false);

    const label = screen.getByRole('button', {
      name: 'Invernadero Norte, 600 × 300 cm'
    });
    expect(label).not.toHaveAttribute('tabindex');
    expect(
      container.querySelector('.layout-greenhouses--inert')
    ).not.toBeNull();
  });

  it('draws nothing for an empty list', () => {
    render(
      <svg>
        <LayoutGreenhouseLayer
          greenhouses={[]}
          interactive={false}
          selectedId={null}
          conflictingIds={[]}
        />
      </svg>
    );

    expect(screen.queryByRole('button')).toBeNull();
  });
});
