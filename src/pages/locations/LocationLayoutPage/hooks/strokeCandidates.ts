import type { BrushCandidatePosition } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { TransplantDistribution } from './transplantDistribution';

export function strokeCandidates(
  pending: readonly UnplacedCrop[],
  { positions, omitted }: TransplantDistribution
): readonly BrushCandidatePosition[] {
  const free = pending.flatMap(({ id, vitalRadius }) => {
    const position = positions.get(id);
    return position ? [{ position, vitalRadius, isValid: true }] : [];
  });
  const conflicting = omitted.map(({ position, vitalRadius }) => ({
    position,
    vitalRadius,
    isValid: false
  }));
  return [...free, ...conflicting].map((candidate, itemIndex) => ({
    ...candidate,
    rowIndex: 0,
    itemIndex
  }));
}
