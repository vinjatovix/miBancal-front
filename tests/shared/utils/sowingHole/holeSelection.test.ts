import { describe, expect, it } from 'vitest';

import {
  expandToHoles,
  toggleHole
} from '../../../../src/shared/utils/sowingHole/holeSelection';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const BED_A = '00000000-0000-4000-8000-000000000001';
const BED_B = '00000000-0000-4000-8000-000000000002';
const HOLE_1 = '00000000-0000-4000-8000-000000000010';
const HOLE_2 = '00000000-0000-4000-8000-000000000020';

const cropH1_1 = buildCropPlacementItem({
  id: 'c1',
  bedId: BED_A,
  holeId: HOLE_1
});
const cropH1_2 = buildCropPlacementItem({
  id: 'c2',
  bedId: BED_A,
  holeId: HOLE_1
});
const cropH1_3 = buildCropPlacementItem({
  id: 'c3',
  bedId: BED_A,
  holeId: HOLE_1
});
const cropH2_1 = buildCropPlacementItem({
  id: 'c4',
  bedId: BED_A,
  holeId: HOLE_2
});
const cropLoose = buildCropPlacementItem({
  id: 'c5',
  bedId: BED_A,
  holeId: undefined
});
const cropBedB = buildCropPlacementItem({
  id: 'c6',
  bedId: BED_B,
  holeId: HOLE_1
});

const allCrops = [cropH1_1, cropH1_2, cropH1_3, cropH2_1, cropLoose, cropBedB];

describe('expandToHoles', () => {
  it('expands a single crop id to all crops sharing its holeId in the same bed', () => {
    const selected = expandToHoles(['c1'], allCrops);

    expect(selected).toEqual(new Set(['c1', 'c2', 'c3']));
  });

  it('does not expand to crops with the same holeId in a different bed', () => {
    const selected = expandToHoles(['c1'], allCrops);

    expect(selected.has('c6')).toBe(false);
  });

  it('keeps solitary crop id without holeId unchanged', () => {
    const selected = expandToHoles(['c5'], allCrops);

    expect(selected).toEqual(new Set(['c5']));
  });
});

describe('toggleHole', () => {
  it('selects the entire hole when selecting an unselected crop', () => {
    const current = new Set<string>();

    const next = toggleHole(current, 'c1', allCrops);

    expect(next).toEqual(new Set(['c1', 'c2', 'c3']));
  });

  it('deselects the entire hole when toggling an already selected crop', () => {
    const current = new Set(['c1', 'c2', 'c3', 'c4']);

    const next = toggleHole(current, 'c2', allCrops);

    expect(next).toEqual(new Set(['c4']));
  });

  it('toggles only the solitary crop when it has no holeId', () => {
    const current = new Set(['c1']);

    const withLoose = toggleHole(current, 'c5', allCrops);
    expect(withLoose).toEqual(new Set(['c1', 'c5']));

    const withoutLoose = toggleHole(withLoose, 'c5', allCrops);
    expect(withoutLoose).toEqual(new Set(['c1']));
  });
});
