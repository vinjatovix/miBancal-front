import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, vi } from 'vitest';

import LayoutSelectionActionBar from '../../src/components/beds/layout/LayoutSelectionActionBar';
import LocationCropsLayer from '../../src/components/beds/layout/LocationCropsLayer';
import LocationPlacementLayer from '../../src/components/beds/layout/LocationPlacementLayer';
import type { ResolvedBed } from '../../src/components/beds/layout/utils/layoutTypes';
import type {
  CropGrowthStatusView,
  CropPlacementItem
} from '../../src/types/PlantInstance/plantPlacementTypes';
import { expectNoAxeViolations } from '../test-utils/axe';
import '../../src/i18n/messages/beds';

const bed: ResolvedBed = {
  id: 'bed-1',
  name: 'B1',
  width: 200,
  height: 240,
  shape: { kind: 'rectangle' },
  position: { x: 10, y: 20 },
  rotation: 0
};

function buildCrop(
  id: string,
  x: number,
  growthStatus: CropGrowthStatusView
): CropPlacementItem {
  return {
    id,
    bedId: bed.id,
    plantId: 'plant-1',
    commonName: 'Lechuga',
    position: { x, y: 60 },
    vitalRadius: 15,
    growthStatus,
    version: 1
  };
}

const cropsByBed = new Map([
  [
    bed.id,
    [
      buildCrop('crop-living', 30, 'growing'),
      buildCrop('crop-harvested', 70, 'harvested'),
      buildCrop('crop-dead', 110, 'dead'),
      buildCrop('crop-unknown', 150, 'unknown')
    ]
  ]
]);

describe('crop growth status a11y', () => {
  it.each(['light', 'dark'] as const)(
    'has no axe violations in the view layer with living and final crops (%s)',
    async (theme) => {
      const { container } = render(
        <svg>
          <LocationCropsLayer
            pxPerCm={10}
            beds={[bed]}
            cropsByBed={cropsByBed}
          />
        </svg>
      );

      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations in the planting layer with living and final crops (%s)',
    async (theme) => {
      const { container } = render(
        <svg>
          <LocationPlacementLayer
            pxPerCm={10}
            beds={[bed]}
            cropsByBed={cropsByBed}
            selectedCropId="crop-harvested"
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

  function renderSelectionBar() {
    return render(
      <LayoutSelectionActionBar
        count={1}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
        onClear={vi.fn()}
        selectedCrops={[{ name: 'Lechuga', status: 'growing' }]}
        onChangeCropStatus={vi.fn()}
      />
    );
  }

  it.each(['light', 'dark'] as const)(
    'has no axe violations in the selection bar with one selected crop (%s)',
    async (theme) => {
      const { container } = renderSelectionBar();

      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations with the final status confirmation open (%s)',
    async (theme) => {
      const user = userEvent.setup();
      const { container } = renderSelectionBar();

      await user.selectOptions(
        screen.getByRole('combobox', { name: 'Estado de Lechuga' }),
        'harvested'
      );
      screen.getByRole('alertdialog');

      await expectNoAxeViolations(container, { theme });
    }
  );
});
