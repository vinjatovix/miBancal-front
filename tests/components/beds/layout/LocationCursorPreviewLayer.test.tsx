import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import LocationCursorPreviewLayer from '../../../../src/components/beds/layout/LocationCursorPreviewLayer';
import type {
  CursorPreview,
  GroupMovePreviewItem
} from '../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildResolvedBed } from '../../../fixtures/layoutTouchFixtures';

const BED = buildResolvedBed({
  id: 'bed-1',
  position: { x: 10, y: 20 },
  rotation: 90
});

const SEEDBED = buildResolvedBed({ id: 'seedbed-1', bedType: 'seedbed' });

function item(overrides: Partial<GroupMovePreviewItem> = {}) {
  return {
    id: 'cursor-preview-0',
    local: { x: 30, y: 40 },
    vitalRadius: 12,
    commonName: 'Tomate',
    hasCollision: false,
    isOutOfBounds: false,
    ...overrides
  };
}

function preview(
  items: readonly GroupMovePreviewItem[] = [item()],
  bedId = BED.id
): CursorPreview {
  return { bedId, items };
}

function renderLayer(value: CursorPreview | null) {
  return render(
    <svg>
      <LocationCursorPreviewLayer beds={[BED, SEEDBED]} preview={value} />
    </svg>
  );
}

function layerOf(container: HTMLElement): Element | null {
  return container.querySelector('.location-cursor-preview-layer');
}

describe('LocationCursorPreviewLayer', () => {
  it('renders nothing without a preview', () => {
    const { container } = renderLayer(null);

    expect(layerOf(container)).toBeNull();
  });

  it('renders nothing for a bed that is not placed', () => {
    const { container } = renderLayer(preview([item()], 'bed-missing'));

    expect(layerOf(container)).toBeNull();
  });

  it('draws a hidden, inert layer in the bed frame', () => {
    const { container } = renderLayer(preview());

    const layer = layerOf(container);
    expect(layer?.getAttribute('aria-hidden')).toBe('true');
    expect(layer?.getAttribute('pointer-events')).toBe('none');
    expect(layer?.getAttribute('transform')).toBe(
      'translate(10 20) rotate(90)'
    );
  });

  it('draws one mark per entry', () => {
    const { container } = renderLayer(
      preview([item(), item({ id: 'cursor-preview-1' })])
    );

    expect(
      container.querySelectorAll('.location-placement-layer__preview')
    ).toHaveLength(2);
  });

  it('draws the vital radius in a regular bed', () => {
    const { container } = renderLayer(preview());

    expect(
      container
        .querySelector('.location-placement-layer__radius')
        ?.getAttribute('r')
    ).toBe('12');
  });

  it('has no title', () => {
    const { container } = renderLayer(preview());

    expect(layerOf(container)).not.toBeNull();
    expect(container.querySelector('title')).toBeNull();
  });

  it.each([
    [{ hasCollision: true }, 'location-placement-layer__preview--collision'],
    [{ isOutOfBounds: true }, 'location-placement-layer__preview--out']
  ])('marks the entry state %o', (overrides, className) => {
    const { container } = renderLayer(preview([item(overrides)]));

    expect(container.querySelector(`.${className}`)).not.toBeNull();
  });

  it('draws only the hole centre in a seedbed', () => {
    const { container } = renderLayer(preview([item()], SEEDBED.id));

    expect(layerOf(container)).not.toBeNull();
    expect(
      container.querySelector('.location-placement-layer__radius')
    ).toBeNull();
    expect(
      container.querySelector('.location-placement-layer__center')
    ).not.toBeNull();
  });
});
