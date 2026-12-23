import { act, renderHook } from '@testing-library/react';
import type { MouseEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { useLayoutMarqueeSelection } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutMarqueeSelection';
import { useTransplantSeedMarks } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useTransplantSeedMarks';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const seedbed = buildResolvedBed({
  id: 'bed-a',
  name: 'Semillero A',
  bedType: 'seedbed',
  width: 100,
  height: 100,
  position: { x: 0, y: 0 }
});

const seeds = ['seed-1', 'seed-2'].map((id) =>
  buildCropPlacementItem({
    id,
    bedId: 'bed-a',
    holeId: 'hole-1',
    position: { x: 50, y: 50 }
  })
);

const beds = [seedbed];
const bedsById = new Map([['bed-a', seedbed]]);
const cropsByBed = new Map([['bed-a', seeds]]);

function setup() {
  return renderHook(() => {
    const marquee = useLayoutMarqueeSelection({
      isEnabled: true,
      beds,
      bedsById,
      cropsByBed,
      activeBedId: 'bed-a',
      addCrops: vi.fn(() => []),
      moveCrops: vi.fn(),
      removeCrops: vi.fn(),
      onAnnounceError: vi.fn()
    });
    return { marquee, marks: useTransplantSeedMarks(marquee.selectedCropIds) };
  });
}

function clickHole({ result }: ReturnType<typeof setup>): void {
  const event = { shiftKey: false, stopPropagation: vi.fn() };
  act(() =>
    result.current.marquee.handleCropClick(
      event as unknown as MouseEvent,
      'seed-1'
    )
  );
}

describe('useTransplantSeedMarks', () => {
  it('clears the marked seeds when the selected hole is clicked again', () => {
    const view = setup();
    clickHole(view);
    act(() => view.result.current.marks.toggleSeed('seed-2'));
    expect(view.result.current.marks.markedSeedIds).toEqual(
      new Set(['seed-2'])
    );

    clickHole(view);

    expect(view.result.current.marquee.selectedCropIds).toEqual(
      new Set(['seed-1', 'seed-2'])
    );
    expect(view.result.current.marks.markedSeedIds).toEqual(new Set());
  });
});
