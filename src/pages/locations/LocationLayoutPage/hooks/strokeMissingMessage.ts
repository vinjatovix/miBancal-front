import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import { SEEDBED_TYPE, type BedType } from '../../../../types/Bed/Bed';
import {
  BRUSH_PATTERNS,
  type BrushPatternType
} from '../../../../types/PlantInstance/brushSelectionTypes';

export interface StrokeResult {
  readonly placed: number;
  readonly missing: number;
  readonly pattern: BrushPatternType;
  readonly bedType: BedType | null | undefined;
}

function missingMessage(placed: number, missing: number): string {
  if (placed === 0) {
    return missing === 1
      ? t('transplant.unplaced.none_fits_one')
      : t('transplant.unplaced.none_fits', { missing });
  }
  const params = { placed, total: placed + missing, missing };
  return missing === 1
    ? t('transplant.unplaced.partial_one', params)
    : t('transplant.unplaced.partial', params);
}

export function strokeMissingMessage({
  placed,
  missing,
  pattern,
  bedType
}: StrokeResult): string | null {
  const placesOneByOne =
    pattern === BRUSH_PATTERNS.individual && bedType !== SEEDBED_TYPE;
  if (missing === 0 || (placesOneByOne && placed > 0)) return null;
  return missingMessage(placed, missing);
}
