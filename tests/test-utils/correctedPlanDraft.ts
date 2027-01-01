import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';

import {
  CORRECTION_SIDES,
  type CropDetailsById
} from '../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import type { LayoutSaveResult } from '../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import { useLayoutPlantingDraft } from '../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPlantingDraft';
import { buildCorrectionTransition } from '../fixtures/plantInstances/buildCropCorrection';
import { buildCropPlacementItem } from '../fixtures/plantInstances/buildPlantInstance';

export const BED_A = 'bed-a';
export const BED_B = 'bed-b';
export const RETIRED_DAY = '2026-12-20';

const CROP_NAMES = { a1: 'Tomate', a2: 'Lechuga', b1: 'Pimiento' } as const;

export type SavedCropId = keyof typeof CROP_NAMES;

function serverCrop(id: SavedCropId, bedId: string, version: number) {
  return buildCropPlacementItem({
    id,
    bedId,
    version,
    commonName: CROP_NAMES[id]
  });
}

export function serverPlan(version = 3) {
  return new Map([
    [
      BED_A,
      [serverCrop('a1', BED_A, version), serverCrop('a2', BED_A, version)]
    ],
    [BED_B, [serverCrop('b1', BED_B, version)]]
  ]);
}

interface PlanProps {
  readonly cropsByBed: ReturnType<typeof serverPlan>;
  readonly cropDetailsById?: CropDetailsById;
}

export function renderCorrectedPlan() {
  const invalidateBeds = vi.fn().mockResolvedValue(undefined);
  const initialProps: PlanProps = { cropsByBed: serverPlan() };
  const view = renderHook(
    (props: PlanProps) =>
      useLayoutPlantingDraft({ ...props, invalidateBeds, today: '2026-12-25' }),
    { initialProps }
  );
  return { ...view, invalidateBeds };
}

export type PlanResult = ReturnType<typeof renderCorrectedPlan>['result'];

export function correct(result: PlanResult, ...ids: SavedCropId[]): void {
  act(() =>
    result.current.correctCrops(
      ids.map((cropId) =>
        buildCorrectionTransition({
          cropId,
          cropName: CROP_NAMES[cropId],
          version: 3
        })
      ),
      CORRECTION_SIDES.to
    )
  );
}

export function retire(result: PlanResult, ...ids: SavedCropId[]): void {
  act(() =>
    result.current.removeCrops(ids, {
      reason: 'harvested',
      endedAt: RETIRED_DAY
    })
  );
}

export async function save(result: PlanResult): Promise<LayoutSaveResult> {
  return act(() => result.current.save());
}
