import { describe, expect, it, vi } from 'vitest';

import { applySeedbedStroke } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/seedbedBrushStroke';
import { toPlacingPlant } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPalettePlacement';
import { t } from '../../../../../src/i18n/core/t';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';

const seedbed = buildResolvedBed({ bedType: 'seedbed' });
const HOLES = [
  { x: 20, y: 20 },
  { x: 60, y: 20 }
];

function stroke(placedPerHole: readonly (readonly string[] | null)[]) {
  const placeHole = vi.fn((center: { readonly x: number }) => {
    const index = HOLES.findIndex((hole) => hole.x === center.x);
    return placedPerHole[index];
  });
  const onSuccess = vi.fn();
  const onWarning = vi.fn();
  applySeedbedStroke(
    HOLES,
    seedbed,
    toPlacingPlant(buildPlantListItem()),
    placeHole,
    onSuccess,
    onWarning
  );
  return { onSuccess, onWarning };
}

describe('applySeedbedStroke', () => {
  it('warns that nothing was sown when every hole is rejected', () => {
    const { onSuccess, onWarning } = stroke([null, null]);

    expect(onWarning).toHaveBeenCalledExactlyOnceWith(
      t('bed.placement.brush_result_none')
    );
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('announces only the seeds of the accepted holes', () => {
    const { onSuccess, onWarning } = stroke([null, ['seed-1', 'seed-2']]);

    expect(onSuccess).toHaveBeenCalledExactlyOnceWith('Se colocaron 2 plantas');
    expect(onWarning).not.toHaveBeenCalled();
  });
});
