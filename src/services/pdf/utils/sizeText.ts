import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/gardenPdf';
import { geometryForShape } from '../../../shared/utils/bedShape/bedShapeGeometry';
import type { ShapedBedSize } from '../../../shared/utils/bedShape/bedShapeTypes';
import { formatDecimal } from '../../../shared/utils/formatDecimal';

export function sizeText({ shape, width, height }: ShapedBedSize): string {
  return geometryForShape(shape).sizeDescription === 'diameter'
    ? t('gardenPdf.size_diameter', { diameter: formatDecimal(width) })
    : t('gardenPdf.size_sides', {
        width: formatDecimal(width),
        height: formatDecimal(height)
      });
}
