import type {
  DuplicationResult,
  DuplicationSummaryFigures
} from './bedDuplicationTypes';

export function summarizeDuplication(
  result: DuplicationResult
): DuplicationSummaryFigures {
  const placed = result.created.filter((bed) => bed.placed);
  const withoutCropsNames = result.cropsRequested
    ? result.created
        .filter((bed) => bed.cropsCopied === false)
        .map((bed) => bed.name)
    : [];
  const unplacedNames = result.created
    .filter((bed) => !bed.placed)
    .map((bed) => bed.name);
  return {
    placedCount: placed.length,
    outsideFrameCount: placed.filter((bed) => bed.outsideFrame).length,
    unplacedNames,
    withoutCropsNames,
    isComplete:
      result.failedAt === null &&
      result.layoutError === null &&
      unplacedNames.length === 0 &&
      withoutCropsNames.length === 0
  };
}
