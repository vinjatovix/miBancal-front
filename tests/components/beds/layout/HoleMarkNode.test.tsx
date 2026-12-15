import { fireEvent, render, screen } from '@testing-library/react';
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

describe('HoleMarkNode', () => {
  it('renders the mark button with accessible label and seed count', () => {
    render(
      <svg>
        <HoleMarkNode
          mark={sampleMark}
          bedId="bed-1"
          isSingleSelected={false}
          isGroupMember={false}
          onSelectCrop={vi.fn()}
          onCropPointerDown={vi.fn()}
          onCropPointerMove={vi.fn()}
          onCropPointerUp={vi.fn()}
        />
      </svg>
    );

    const button = screen.getByRole('button');

    expect(button).toHaveAccessibleName(
      t('seeds.sowing.mark_aria_label', { count: '3' })
    );
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('selects the first crop when clicked', () => {
    const onSelectCrop = vi.fn();
    render(
      <svg>
        <HoleMarkNode
          mark={sampleMark}
          bedId="bed-1"
          isSingleSelected={false}
          isGroupMember={false}
          onSelectCrop={onSelectCrop}
          onCropPointerDown={vi.fn()}
          onCropPointerMove={vi.fn()}
          onCropPointerUp={vi.fn()}
        />
      </svg>
    );

    fireEvent.click(screen.getByRole('button'));

    expect(onSelectCrop).toHaveBeenCalledWith('crop-1');
  });

  it.each(['Enter', ' '])(
    'selects the first crop when %s key is pressed',
    (key) => {
      const onSelectCrop = vi.fn();
      render(
        <svg>
          <HoleMarkNode
            mark={sampleMark}
            bedId="bed-1"
            isSingleSelected={false}
            isGroupMember={false}
            onSelectCrop={onSelectCrop}
            onCropPointerDown={vi.fn()}
            onCropPointerMove={vi.fn()}
            onCropPointerUp={vi.fn()}
          />
        </svg>
      );

      fireEvent.keyDown(screen.getByRole('button'), { key });

      expect(onSelectCrop).toHaveBeenCalledWith('crop-1');
    }
  );

  it('does not select crop on unrelated key press', () => {
    const onSelectCrop = vi.fn();
    render(
      <svg>
        <HoleMarkNode
          mark={sampleMark}
          bedId="bed-1"
          isSingleSelected={false}
          isGroupMember={false}
          onSelectCrop={onSelectCrop}
          onCropPointerDown={vi.fn()}
          onCropPointerMove={vi.fn()}
          onCropPointerUp={vi.fn()}
        />
      </svg>
    );

    fireEvent.keyDown(screen.getByRole('button'), { key: 'ArrowDown' });

    expect(onSelectCrop).not.toHaveBeenCalled();
  });
});
