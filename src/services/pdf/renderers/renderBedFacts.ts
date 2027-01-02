import type { jsPDF } from 'jspdf';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { tValue } from '../../../i18n/core/tValue';
import '../../../i18n/messages/beds';
import '../../../i18n/messages/gardenPdf';
import { geometryForShape } from '../../../shared/utils/bedShape/bedShapeGeometry';
import { formatDecimal } from '../../../shared/utils/formatDecimal';
import { formatSquareMeters } from '../../../shared/utils/formatMeasures';
import type { BedPdfSheetData } from '../../../types/Export/BedPdfExport';
import type { ContentArea } from '../utils/pdfGeometry';
import { applyTextStyle } from '../utils/pdfText';
import {
  FONT_SIZE_LABEL_PT,
  FONT_SIZE_TABLE_BODY_PT,
  LINE_WEIGHT_DIMENSION_MM,
  PDF_GRID,
  PDF_INK_MUTED
} from '../utils/pdfTheme';
import { sizeText } from '../utils/sizeText';

const COLUMN_GAP_MM = 6;
const VALUE_OFFSET_MM = 4.4;
const LINE_MM = 10;
const RULE_OFFSET_MM = 2.6;

const HALF_TURN = 180;
const DIRECTION_SECTOR = 45;
const DIRECTION_KEYS: readonly I18nKey[] = [
  'gardenPdf.directionValues.north_south',
  'gardenPdf.directionValues.northeast_southwest',
  'gardenPdf.directionValues.east_west',
  'gardenPdf.directionValues.northwest_southeast'
];

interface Fact {
  readonly label: I18nKey;
  readonly value: string;
}

function longSideDirection(sheet: BedPdfSheetData): string | null {
  const { northAngle, widthCm, heightCm, shape } = sheet;
  const hasLongSide =
    geometryForShape(shape).allowsRotation && widthCm !== heightCm;
  if (northAngle === null || !hasLongSide) return null;
  const sideAngle = widthCm > heightCm ? HALF_TURN / 2 : 0;
  const bearing =
    (((sideAngle - northAngle) % HALF_TURN) + HALF_TURN) % HALF_TURN;
  const sector = Math.round(bearing / DIRECTION_SECTOR) % DIRECTION_KEYS.length;
  return t(DIRECTION_KEYS[sector]);
}

function factsOf(sheet: BedPdfSheetData): readonly Fact[] {
  const { depthCm, bedType, environment } = sheet;
  const direction = longSideDirection(sheet);
  return [
    {
      label: 'gardenPdf.facts.size',
      value: sizeText({
        shape: sheet.shape,
        width: sheet.widthCm,
        height: sheet.heightCm
      })
    },
    {
      label: 'gardenPdf.facts.area',
      value: formatSquareMeters(sheet.areaCm2)
    },
    ...(depthCm === null
      ? []
      : [
          {
            label: 'gardenPdf.facts.depth' as const,
            value: t('bed.export.pdf_dimension_cm', {
              value: formatDecimal(depthCm)
            })
          }
        ]),
    ...(bedType === null
      ? []
      : [
          {
            label: 'gardenPdf.facts.type' as const,
            value: tValue('bed.typeValues', bedType)
          }
        ]),
    ...(environment === null
      ? []
      : [
          {
            label: 'gardenPdf.facts.environment' as const,
            value: tValue('bed.environmentValues', environment)
          }
        ]),
    ...(direction === null
      ? []
      : [{ label: 'gardenPdf.facts.direction' as const, value: direction }])
  ];
}

export function renderBedFacts(
  doc: jsPDF,
  sheet: BedPdfSheetData,
  area: ContentArea,
  factsWidthMm: number
): number {
  let x = area.xMm;
  let y = area.yMm;
  for (const { label, value } of factsOf(sheet)) {
    applyTextStyle(doc, { sizePt: FONT_SIZE_TABLE_BODY_PT, weight: 'bold' });
    const valueWidth = doc.getTextWidth(value);
    applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, color: PDF_INK_MUTED });
    const width = Math.max(valueWidth, doc.getTextWidth(t(label)));
    if (x > area.xMm && x + width > area.xMm + factsWidthMm) {
      x = area.xMm;
      y += LINE_MM;
    }
    doc.text(t(label), x, y);
    applyTextStyle(doc, { sizePt: FONT_SIZE_TABLE_BODY_PT, weight: 'bold' });
    doc.text(value, x, y + VALUE_OFFSET_MM);
    x += width + COLUMN_GAP_MM;
  }
  const ruleY = y + VALUE_OFFSET_MM + RULE_OFFSET_MM;
  doc.setDrawColor(...PDF_GRID);
  doc.setLineWidth(LINE_WEIGHT_DIMENSION_MM);
  doc.line(area.xMm, ruleY, area.xMm + factsWidthMm, ruleY);
  return ruleY;
}
