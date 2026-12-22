import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PlacementPreviewMark, {
  type PlacementPreviewMarkProps
} from '../../../../src/components/beds/layout/PlacementPreviewMark';

const FREE: PlacementPreviewMarkProps = {
  local: { x: 12, y: 34 },
  vitalRadius: 15,
  hasCollision: false,
  isOutOfBounds: false,
  showsRadius: true
};

function renderMark(overrides: Partial<PlacementPreviewMarkProps> = {}) {
  return render(
    <svg>
      <PlacementPreviewMark {...FREE} {...overrides} />
    </svg>
  );
}

describe('PlacementPreviewMark', () => {
  it('renders a free mark with only the base class', () => {
    const { container } = renderMark();

    const mark = container.querySelector('g');
    expect(mark?.getAttribute('class')).toBe(
      'location-placement-layer__preview'
    );
    expect(mark?.getAttribute('transform')).toBe('translate(12 34)');
    expect(mark?.getAttribute('pointer-events')).toBe('none');
  });

  it.each([
    [{ hasCollision: true }, 'location-placement-layer__preview--collision'],
    [{ isOutOfBounds: true }, 'location-placement-layer__preview--out']
  ])('adds the state class for %o', (overrides, className) => {
    const { container } = renderMark(overrides);

    expect(container.querySelector(`.${className}`)).not.toBeNull();
  });

  it('draws only the centre without the radius', () => {
    const { container } = renderMark({ showsRadius: false });

    expect(
      container.querySelector('.location-placement-layer__radius')
    ).toBeNull();
    expect(
      container.querySelector('.location-placement-layer__center')
    ).not.toBeNull();
  });

  it('draws a minimum radius of 1', () => {
    const { container } = renderMark({ vitalRadius: 0.2 });

    expect(
      container
        .querySelector('.location-placement-layer__radius')
        ?.getAttribute('r')
    ).toBe('1');
  });

  it('omits the title without one', () => {
    const { container } = renderMark();

    expect(container.querySelector('title')).toBeNull();
  });

  it('renders the given title', () => {
    const { container } = renderMark({ title: 'Tomate' });

    expect(container.querySelector('title')?.textContent).toBe('Tomate');
  });
});
