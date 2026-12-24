import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import '../../../src/i18n/messages/beds';
import LayoutSelectionActionBar from '../../../src/components/beds/layout/LayoutSelectionActionBar';
import { BedSelectionBoundingBox } from '../../../src/components/beds/visualizer/BedSelectionBoundingBox';

const COUNT_TEXTS = [
  [1, '1 planta seleccionada'],
  [2, '2 plantas seleccionadas']
] as const;

describe('number of selected crops', () => {
  it.each(COUNT_TEXTS)('shows %i in the selection bar', (count, text) => {
    render(
      <LayoutSelectionActionBar
        count={count}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        onClear={vi.fn()}
      />
    );

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it.each(COUNT_TEXTS)('shows %i next to the selection', (count, text) => {
    render(
      <svg>
        <BedSelectionBoundingBox
          boundingBox={{
            minX: 20,
            minY: 30,
            maxX: 100,
            maxY: 120,
            width: 80,
            height: 90,
            center: { x: 60, y: 75 },
            count
          }}
        />
      </svg>
    );

    expect(screen.getByText(text)).toBeInTheDocument();
  });
});
