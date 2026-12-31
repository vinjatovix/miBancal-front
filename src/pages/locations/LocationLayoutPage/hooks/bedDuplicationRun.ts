import { copyBed } from '../../../../services/beds.service';
import type {
  CopyPlacement,
  DuplicationOutcome,
  DuplicationRequest
} from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import { findCopyPlacements } from '../../../../shared/utils/bedDuplication/findCopyPlacements';
import {
  bodyOf,
  type PlacementFrame
} from '../../../../shared/utils/bedDuplication/placementProbe';
import { isBoxInsideViewBox } from '../../../../shared/utils/bedDuplication/viewBoxVisibility';
import type { BedPlacement } from '../../../../shared/utils/bedShape/bedShapeTypes';
import type { BedShape } from '../../../../types/Bed/BedShape';
import type { CopyBedRequest } from '../../../../types/Bed/BedCopy';

export type DuplicationSource = BedPlacement & {
  readonly id: string;
  readonly name: string;
  readonly shape: BedShape;
};

export interface DuplicationRunInput {
  readonly source: DuplicationSource;
  readonly request: DuplicationRequest;
  readonly obstacles: readonly BedPlacement[];
  readonly frame: PlacementFrame;
  readonly viewBox?: string;
}

export interface CopyBedPlan {
  readonly request: CopyBedRequest;
  readonly copyIds: readonly string[];
}

export function buildCopyBedRequest(
  placements: readonly CopyPlacement[],
  { copyCrops, sownToday }: Pick<DuplicationRequest, 'copyCrops' | 'sownToday'>,
  newId: () => string
): CopyBedPlan {
  const copies = placements.map((placement) => ({
    id: newId(),
    position: placement.position
  }));
  return {
    request: {
      includeCrops: copyCrops,
      ...(copyCrops && sownToday && { sownHere: true }),
      copies
    },
    copyIds: copies.map((copy) => copy.id)
  };
}

function isOutsideView(
  source: DuplicationSource,
  placement: CopyPlacement,
  viewBox: string | undefined
): boolean {
  if (viewBox === undefined) return false;
  const { box } = bodyOf({
    ...source,
    position: placement.position,
    rotation: placement.rotation
  });
  return !isBoxInsideViewBox(box, viewBox);
}

export async function runBedDuplication(
  input: DuplicationRunInput
): Promise<DuplicationOutcome> {
  const placements = findCopyPlacements({
    source: input.source,
    copies: input.request.copies,
    obstacles: input.obstacles,
    frame: input.frame
  });
  const { request, copyIds } = buildCopyBedRequest(
    placements,
    input.request,
    () => crypto.randomUUID()
  );
  await copyBed(input.source.id, request);
  const outsideFrameCount = placements.filter(
    (placement) => !placement.insideFrame
  ).length;
  return {
    copyIds,
    withCrops: input.request.copyCrops,
    outsideFrameCount,
    needsFit:
      outsideFrameCount > 0 ||
      placements.some((placement) =>
        isOutsideView(input.source, placement, input.viewBox)
      )
  };
}
