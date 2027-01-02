import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import LocationPlacementCropNode from '../../../../src/components/beds/layout/LocationPlacementCropNode';
import { t } from '../../../../src/i18n/core/t';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import '../../../../src/i18n/messages/beds';

const crop: CropPlacementItem = {
  id: 'crop-1',
  bedId: 'bed-1',
  plantId: 'plant-1',
  commonName: 'Acedera',
  position: { x: 45.4, y: 300 },
  vitalRadius: 12.5,
  growthStatus: 'planted',
  version: 1
};

const TODAY = '2027-01-15';
const IN_MARCH = '2027-03-03';

const labelParams = { name: 'Acedera', x: '45', y: '300' };

function renderNode(
  overrides: Partial<CropPlacementItem> = {},
  isSingleSelected = false
) {
  const onSelectCrop = vi.fn();
  render(
    <svg>
      <LocationPlacementCropNode
        crop={{ ...crop, ...overrides }}
        bedId="bed-1"
        today={TODAY}
        isSingleSelected={isSingleSelected}
        isGroupMember={false}
        pxPerCm={1}
        onSelectCrop={onSelectCrop}
        onCropPointerDown={vi.fn()}
      />
    </svg>
  );
  return { node: screen.getByRole('button'), onSelectCrop };
}

describe('LocationPlacementCropNode', () => {
  it('keeps the regular label and classes without a conflict', () => {
    const { node } = renderNode();

    expect(node).toHaveAccessibleName(
      t('bed.placement.crop_label', labelParams)
    );
    expect(node.getAttribute('class')).toBe('location-placement-layer__node');
  });

  it('marks the crop that prevents saving', () => {
    const { node } = renderNode({ saveConflict: 'offending' });

    expect(node).toHaveAccessibleName(
      t('bed.placement.crop_label_conflict', labelParams)
    );
    expect(node).toHaveClass('location-placement-layer__node--conflict');
    expect(node).not.toHaveClass(
      'location-placement-layer__node--conflict-peer'
    );
  });

  it('marks the crop it collides with', () => {
    const { node } = renderNode({ saveConflict: 'colliding' });

    expect(node).toHaveAccessibleName(
      t('bed.placement.crop_label_conflict_peer', labelParams)
    );
    expect(node).toHaveClass('location-placement-layer__node--conflict-peer');
    expect(node).not.toHaveClass('location-placement-layer__node--conflict');
  });

  it.each([true, false])(
    'keeps the selection state %s with a conflict mark',
    (isSingleSelected) => {
      const { node, onSelectCrop } = renderNode(
        { saveConflict: 'offending' },
        isSingleSelected
      );

      expect(node).toHaveAttribute('aria-pressed', String(isSingleSelected));
      fireEvent.click(node);
      expect(onSelectCrop).toHaveBeenCalledWith('crop-1');
    }
  );

  it('marks a planned crop with its class, a hollow ring and its day', () => {
    const { node } = renderNode({ enteredAt: IN_MARCH });

    expect(node).toHaveClass('planned-crop-node');
    expect(node.querySelector('.planned-crop-node__mark')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
    expect(node).toHaveAccessibleName(/Prevista para el 3 de marzo$/);
  });

  it('draws a crop that enters today as any other', () => {
    const { node } = renderNode({ enteredAt: TODAY });

    expect(node).not.toHaveClass('planned-crop-node');
    expect(node.querySelector('.planned-crop-node__mark')).toBeNull();
  });

  it.each(['harvested', 'dead'] as const)(
    'keeps the own mark of a %s crop with a day to come',
    (growthStatus) => {
      const { node } = renderNode({ growthStatus, enteredAt: IN_MARCH });

      expect(node).not.toHaveClass('planned-crop-node');
      expect(node.querySelector('.planned-crop-node__mark')).toBeNull();
      expect(
        node.querySelector(`.location-placement-layer__${growthStatus}-mark`)
      ).toBeInTheDocument();
    }
  );
});
