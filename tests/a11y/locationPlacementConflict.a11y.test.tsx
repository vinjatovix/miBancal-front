import { render } from '@testing-library/react';
import { describe, it, vi } from 'vitest';

import LocationPlacementLayer from '../../src/components/beds/layout/LocationPlacementLayer';
import type { ResolvedBed } from '../../src/components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../src/types/PlantInstance/plantPlacementTypes';
import { expectNoAxeViolations } from '../test-utils/axe';
import '../../src/i18n/messages/beds';

const bed: ResolvedBed = {
  id: 'bed-1',
  name: 'B1',
  width: 120,
  height: 240,
  shape: { kind: 'rectangle' },
  position: { x: 10, y: 20 },
  rotation: 0
};

function buildCrop(
  id: string,
  x: number,
  saveConflict: CropPlacementItem['saveConflict']
): CropPlacementItem {
  return {
    id,
    bedId: bed.id,
    plantId: 'plant-1',
    commonName: 'Lechuga',
    position: { x, y: 60 },
    vitalRadius: 15,
    growthStatus: 'planted',
    version: 1,
    saveConflict
  };
}

describe('LocationPlacementLayer save conflict a11y', () => {
  it.each(['light', 'dark'] as const)(
    'has no axe violations with offending and colliding crops (%s)',
    async (theme) => {
      const { container } = render(
        <svg>
          <LocationPlacementLayer
            pxPerCm={10}
            beds={[bed]}
            cropsByBed={
              new Map([
                [
                  bed.id,
                  [
                    buildCrop('crop-1', 40, 'offending'),
                    buildCrop('crop-2', 60, 'colliding')
                  ]
                ]
              ])
            }
            selectedCropId={null}
            preview={null}
            onSelectCrop={vi.fn()}
            onCropPointerDown={vi.fn()}
            onCropPointerMove={vi.fn()}
            onCropPointerUp={vi.fn()}
          />
        </svg>
      );

      await expectNoAxeViolations(container, { theme });
    }
  );
});
