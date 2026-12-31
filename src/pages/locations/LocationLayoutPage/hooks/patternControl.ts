import type { BrushPatternType } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import type { LayoutTransplant } from './useLayoutTransplant';

export interface PatternControl {
  readonly active: BrushPatternType;
  readonly choose: (pattern: BrushPatternType) => void;
}

export function patternControlOf(
  placement: Pick<
    ReturnType<typeof useLayoutPlantPlacement>,
    'brushPattern' | 'setBrushPattern'
  >,
  transplant:
    Pick<LayoutTransplant, 'isPlacing' | 'draft' | 'setPattern'> | undefined
): PatternControl {
  return transplant?.isPlacing && transplant.draft
    ? { active: transplant.draft.pattern, choose: transplant.setPattern }
    : { active: placement.brushPattern, choose: placement.setBrushPattern };
}
