import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutCanvas from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import { LAYOUT_MODES } from '../../../../src/components/beds/layout/utils/layoutTypes';
import { useBedViewport } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import '../../../../src/i18n/messages/seeds';
import { PLANTING_TOOLS } from '../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildResolvedBed } from '../../../fixtures/layoutTouchFixtures';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';
import { mousePointer } from '../../../test-utils/layoutCursorPreviewPage';

const BED = buildResolvedBed({
  id: 'bed-1',
  name: 'Suelo',
  width: 100,
  height: 100,
  position: { x: 0, y: 0 },
  rotation: 0
});
const CROP = buildCropPlacementItem({
  id: 'crop-1',
  bedId: BED.id,
  commonName: 'Tomate',
  position: { x: 50, y: 50 },
  vitalRadius: 10
});

interface CropHandlers {
  readonly onCropSelect: (cropId: string) => void;
  readonly onCropDragStart?: (cropId: string) => void;
}

function CanvasWithCrop(handlers: CropHandlers) {
  return (
    <LocationLayoutCanvas
      beds={[BED]}
      viewBox="0 0 400 400"
      label="Plano"
      mode={LAYOUT_MODES.plants}
      toolMode={PLANTING_TOOLS.brush}
      cropsByBed={new Map([[BED.id, [CROP]]])}
      viewport={useBedViewport()}
      onSelectBed={vi.fn()}
      onBedMove={vi.fn()}
      {...handlers}
    />
  );
}

function pressCrop(): void {
  fireEvent.pointerDown(
    screen.getByRole('button', { name: /^Tomate/ }),
    mousePointer({ clientX: 50, clientY: 50, buttons: 1 })
  );
}

beforeEach(stubIdentityCanvasGeometry);

afterEach(restoreCanvasGeometry);

describe('LocationLayoutCanvas - pressing a crop', () => {
  it('starts the drag before changing the selection', () => {
    const calls: string[] = [];
    render(
      <CanvasWithCrop
        onCropDragStart={(cropId) => calls.push(`drag ${cropId}`)}
        onCropSelect={(cropId) => calls.push(`select ${cropId}`)}
      />
    );

    pressCrop();

    expect(calls).toEqual(['drag crop-1', 'select crop-1']);
  });

  it('selects the crop when it cannot be dragged', () => {
    const onCropSelect = vi.fn();
    render(<CanvasWithCrop onCropSelect={onCropSelect} />);

    pressCrop();

    expect(onCropSelect).toHaveBeenCalledExactlyOnceWith('crop-1');
  });
});
