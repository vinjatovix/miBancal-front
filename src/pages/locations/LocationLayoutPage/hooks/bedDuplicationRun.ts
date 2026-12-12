import { createBed } from '../../../../services/beds.service';
import {
  getLocationLayout,
  updateBedsLayout
} from '../../../../services/locations.service';
import { sendPlantInstanceBatch } from '../../../../services/plantInstanceBatch';
import { batchPlacePlantInstances } from '../../../../services/plantInstances.service';
import { ApiError } from '../../../../shared/errors/ApiError';
import {
  MAX_NAME_ATTEMPTS,
  type CopyPlacement,
  type DuplicatedBed,
  type DuplicationLayoutError,
  type DuplicationProgress,
  type DuplicationRequest,
  type DuplicationResult
} from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import {
  nextCopyNames,
  nextFreeCopyName
} from '../../../../shared/utils/bedDuplication/copyNames';
import { findCopyPlacements } from '../../../../shared/utils/bedDuplication/findCopyPlacements';
import { livingCropItems } from '../../../../shared/utils/bedDuplication/livingCrops';
import {
  bodyOf,
  type PlacementFrame
} from '../../../../shared/utils/bedDuplication/placementProbe';
import { isBoxInsideViewBox } from '../../../../shared/utils/bedDuplication/viewBoxVisibility';
import { runInSeries } from '../../../../shared/utils/runInSeries';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import {
  isKnownBedShapeKind,
  toBedShapeInput
} from '../../../../types/Bed/BedShape';
import type {
  BedEnvironment,
  BedType,
  CreateBedRequest
} from '../../../../types/Bed/Bed';
import type { BedShape } from '../../../../types/Bed/BedShape';
import type { BedPlacement } from '../../../../shared/utils/bedShape/bedShapeTypes';
import type { LayoutCrop } from '../../../../types/Location/LocationLayout';

export interface DuplicationSource extends BedPlacement {
  readonly id: string;
  readonly name: string;
  readonly depth: number;
  readonly locationId: string;
  readonly shape: BedShape;
  readonly bedType?: BedType | null;
  readonly environment?: BedEnvironment | null;
}

export interface DuplicationRunInput {
  readonly source: DuplicationSource;
  readonly request: DuplicationRequest;
  readonly takenNames: readonly string[];
  readonly obstacles: readonly BedPlacement[];
  readonly frame: PlacementFrame;
  readonly liveCrops: readonly LayoutCrop[];
  readonly viewBox?: string;
  readonly onProgress: (progress: DuplicationProgress) => void;
}

interface CreatedCopy {
  readonly id: string;
  readonly name: string;
  readonly placement: CopyPlacement;
}

function createBody(
  source: DuplicationSource,
  id: string,
  name: string
): CreateBedRequest {
  return {
    id,
    name,
    width: source.width,
    height: source.height,
    depth: source.depth,
    locationId: source.locationId,
    ...(isKnownBedShapeKind(source.shape.kind)
      ? { shape: toBedShapeInput(source.shape.kind) }
      : {}),
    ...(source.environment ? { environment: source.environment } : {}),
    ...(source.bedType ? { bedType: source.bedType } : {})
  };
}

function isNameConflict(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409;
}

async function createWithFreeName(
  source: DuplicationSource,
  id: string,
  plannedName: string,
  reservedNames: readonly string[]
): Promise<string> {
  let name = plannedName;
  for (let attempt = 1; ; attempt += 1) {
    try {
      await createBed(createBody(source, id, name));
      return name;
    } catch (error) {
      if (!isNameConflict(error) || attempt >= MAX_NAME_ATTEMPTS) throw error;
      name = nextFreeCopyName(source.name, [...reservedNames, name]);
    }
  }
}

async function createCopies(
  input: DuplicationRunInput,
  names: readonly string[],
  placements: readonly CopyPlacement[]
): Promise<{ created: CreatedCopy[]; failedAt: number | null }> {
  const created: CreatedCopy[] = [];
  const total = input.request.copies;
  for (let index = 0; index < total; index += 1) {
    input.onProgress({ current: index + 1, total });
    const id = crypto.randomUUID();
    try {
      const name = await createWithFreeName(input.source, id, names[index], [
        ...input.takenNames,
        ...names
      ]);
      created.push({ id, name, placement: placements[index] });
    } catch {
      return { created, failedAt: index };
    }
  }
  return { created, failedAt: null };
}

async function placeCopies(
  locationId: string,
  copies: readonly CreatedCopy[]
): Promise<DuplicationLayoutError> {
  if (copies.length === 0) return null;
  try {
    const { etag } = await getLocationLayout(locationId);
    await updateBedsLayout(
      locationId,
      copies.map((copy) => ({
        id: copy.id,
        position: copy.placement.position,
        rotation: copy.placement.rotation
      })),
      etag
    );
    return null;
  } catch (error) {
    return error instanceof ApiError && error.status === 412
      ? 'concurrency'
      : 'other';
  }
}

async function sowCopy(
  bedId: string,
  input: DuplicationRunInput
): Promise<boolean> {
  try {
    const items = livingCropItems(
      input.liveCrops,
      input.source.bedType,
      todayCalendarDate()
    );
    await sendPlantInstanceBatch(
      items,
      async (part) => {
        await batchPlacePlantInstances({ bedId, items: part });
      },
      () => undefined
    );
    return true;
  } catch {
    return false;
  }
}

async function sowCopies(
  input: DuplicationRunInput,
  copies: readonly CreatedCopy[]
): Promise<ReadonlyMap<string, boolean>> {
  const outcomes = new Map<string, boolean>();
  await runInSeries(copies, async (copy) => {
    outcomes.set(copy.id, await sowCopy(copy.id, input));
  });
  return outcomes;
}

function describeCopy(
  input: DuplicationRunInput,
  copy: CreatedCopy,
  layoutError: DuplicationLayoutError,
  sown: ReadonlyMap<string, boolean>
): DuplicatedBed {
  const box = bodyOf({
    ...input.source,
    position: copy.placement.position,
    rotation: copy.placement.rotation
  }).box;
  const placed = layoutError === null;
  return {
    id: copy.id,
    name: copy.name,
    placed,
    outsideFrame: !copy.placement.insideFrame,
    outsideView:
      input.viewBox !== undefined && !isBoxInsideViewBox(box, input.viewBox),
    cropsCopied: input.request.copyCrops ? (sown.get(copy.id) ?? false) : null
  };
}

export async function runBedDuplication(
  input: DuplicationRunInput
): Promise<DuplicationResult> {
  const names = nextCopyNames(
    input.source.name,
    input.takenNames,
    input.request.copies
  );
  const placements = findCopyPlacements({
    source: input.source,
    copies: input.request.copies,
    obstacles: input.obstacles,
    frame: input.frame
  });
  const { created, failedAt } = await createCopies(input, names, placements);
  const layoutError = await placeCopies(input.source.locationId, created);
  const sown =
    input.request.copyCrops && layoutError === null
      ? await sowCopies(input, created)
      : new Map<string, boolean>();
  return {
    requested: input.request.copies,
    created: created.map((copy) =>
      describeCopy(input, copy, layoutError, sown)
    ),
    failedAt,
    layoutError,
    cropsRequested: input.request.copyCrops
  };
}
