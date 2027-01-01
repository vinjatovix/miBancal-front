import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import HoleMarkNode from '../../../../src/components/beds/layout/HoleMarkNode';
import { t } from '../../../../src/i18n/core/t';
import type { HoleMark } from '../../../../src/shared/utils/sowingHole/holeMarks';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import '../../../../src/i18n/messages/seeds';

const sampleCrop: CropPlacementItem = {
  id: 'crop-1',
  bedId: 'bed-1',
  plantId: 'plant-1',
  commonName: 'Zanahoria',
  position: { x: 10, y: 20 },
  vitalRadius: 8,
  growthStatus: 'planted',
  version: 1
};

const sampleMark: HoleMark = {
  id: 'mark-1',
  holeId: 'hole-1',
  bedId: 'bed-1',
  plantId: 'plant-1',
  position: { x: 10, y: 20 },
  count: 3,
  crops: [sampleCrop]
};

const TODAY = '2027-01-15';
const IN_MARCH = '2027-03-03';
const IN_APRIL = '2027-04-10';

const HIT_SQUARE = [
  { x: -2, y: -2 },
  { x: 2, y: -2 },
  { x: 2, y: 2 },
  { x: -2, y: 2 }
];

function renderNode(
  props: Partial<ComponentProps<typeof HoleMarkNode>> = {}
): ReturnType<typeof render> {
  return render(
    <svg>
      <HoleMarkNode
        mark={sampleMark}
        bedId="bed-1"
        today={TODAY}
        isSingleSelected={false}
        isGroupMember={false}
        pxPerCm={10}
        hitPolygon={HIT_SQUARE}
        onSelectCrop={vi.fn()}
        onCropPointerDown={vi.fn()}
        {...props}
      />
    </svg>
  );
}

function markWith(vitalRadius: number, count: number): HoleMark {
  return {
    ...sampleMark,
    count,
    crops: [{ ...sampleCrop, vitalRadius }]
  };
}

function markEntering(...days: readonly string[]): HoleMark {
  return {
    ...sampleMark,
    count: days.length,
    crops: days.map((enteredAt, index) => ({
      ...sampleCrop,
      id: `crop-${index}`,
      enteredAt
    }))
  };
}

describe('HoleMarkNode', () => {
  it('names the closest day of a hole whose seeds are all planned', () => {
    renderNode({ mark: markEntering(IN_APRIL, IN_MARCH) });

    const button = screen.getByRole('button');

    expect(button).toHaveAccessibleName(
      'Golpe de 2 semillas. Prevista para el 3 de marzo'
    );
    expect(button).toHaveClass('planned-crop-node');
  });

  it('leaves a hole with a seed already sown as any other', () => {
    renderNode({ mark: markEntering(TODAY, IN_MARCH) });

    const button = screen.getByRole('button');

    expect(button).toHaveAccessibleName('Golpe de 2 semillas');
    expect(button).not.toHaveClass('planned-crop-node');
  });

  it('renders the mark button with accessible label and seed count', () => {
    renderNode();

    const button = screen.getByRole('button');

    expect(button).toHaveAccessibleName(
      t('seeds.sowing.mark_aria_label', { count: '3' })
    );
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it.each([
    [2, 1],
    [30, 1],
    [2, 5],
    [30, 5]
  ])(
    'draws a 3 cm mark for a vital radius of %s cm and %s seeds',
    (vitalRadius, count) => {
      const { container } = renderNode({ mark: markWith(vitalRadius, count) });

      expect(
        container.querySelector('.hole-mark-node__circle')?.getAttribute('r')
      ).toBe('1.5');
    }
  );

  it('writes the count with a 1.6 cm body from 5 px per cm', () => {
    const { container } = renderNode({ pxPerCm: 5 });

    expect(
      container.querySelector('text.hole-mark-node__count')
    ).toHaveAttribute('font-size', '1.6');
  });

  it('hides the count below 5 px per cm and keeps the circle', () => {
    const { container } = renderNode({ pxPerCm: 4 });

    expect(container.querySelector('text')).toBeNull();
    expect(container.querySelector('.hole-mark-node__circle')).not.toBeNull();
  });

  it('paints a hit polygon and keeps the count in the accessible name when it is hidden', () => {
    const { container } = renderNode({ pxPerCm: 1 });

    expect(
      container.querySelector('polygon.hole-mark-node__hit')
    ).toHaveAttribute('points', '-2,-2 2,-2 2,2 -2,2');
    expect(screen.getByRole('button')).toHaveAccessibleName(
      t('seeds.sowing.mark_aria_label', { count: '3' })
    );
  });

  it('selects the first crop when clicked', () => {
    const onSelectCrop = vi.fn();
    renderNode({ onSelectCrop });

    fireEvent.click(screen.getByRole('button'));

    expect(onSelectCrop).toHaveBeenCalledWith('crop-1');
  });

  it.each(['Enter', ' '])(
    'selects the first crop when %s key is pressed',
    (key) => {
      const onSelectCrop = vi.fn();
      renderNode({ onSelectCrop });

      fireEvent.keyDown(screen.getByRole('button'), { key });

      expect(onSelectCrop).toHaveBeenCalledWith('crop-1');
    }
  );

  it('does not select crop on unrelated key press', () => {
    const onSelectCrop = vi.fn();
    renderNode({ onSelectCrop });

    fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });

    expect(onSelectCrop).not.toHaveBeenCalled();
  });
});
