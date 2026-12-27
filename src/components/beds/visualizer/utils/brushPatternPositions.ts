import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  BrushDirectrix,
  BrushPatternType
} from '../../../../types/PlantInstance/brushSelectionTypes';
import {
  generateDoubleRowPositions,
  generateSingleRowPositions,
  generateStaggeredTrianglePositions,
  resolveBrushStepSpacing
} from './brushGeometry';

export function brushPatternPositions(
  pattern: BrushPatternType,
  directrix: BrushDirectrix,
  spacingCmMin?: number
): readonly Coordinates[] {
  if (pattern === 'individual') {
    return [{ x: directrix.end.x, y: directrix.end.y }];
  }
  const spacing = resolveBrushStepSpacing(spacingCmMin);
  if (pattern === 'double-row') {
    return generateDoubleRowPositions(directrix, spacing);
  }
  if (pattern === 'staggered-triangle') {
    return generateStaggeredTrianglePositions(directrix, spacing);
  }
  return generateSingleRowPositions(directrix, spacing);
}
