import type { jsPDF } from 'jspdf';

import type { ContentArea } from '../utils/pdfGeometry';
import { applyTextStyle, truncateText } from '../utils/pdfText';
import {
  FONT_SIZE_LABEL_PT,
  FONT_SIZE_TITLE_PT,
  PDF_INK_MUTED
} from '../utils/pdfTheme';
import { renderBedCompass } from './renderBedCompass';

const COMPASS_RADIUS_MM = 7;
const COMPASS_MARGIN_MM = 12;
const TITLE_BASELINE_MM = 5;
const SUBTITLE_BASELINE_MM = 11;

export const COMPASS_WIDTH_MM = 2 * COMPASS_MARGIN_MM;
export const SHEET_TITLE_MM = 20;

export interface SheetTitle {
  readonly title: string;
  readonly subtitle: string;
}

export function renderSheetTitle(
  doc: jsPDF,
  { title, subtitle }: SheetTitle,
  area: ContentArea
): void {
  const maxWidthMm = area.widthMm - COMPASS_WIDTH_MM;
  applyTextStyle(doc, { sizePt: FONT_SIZE_TITLE_PT, weight: 'bold' });
  doc.text(
    truncateText(doc, title, maxWidthMm),
    area.xMm,
    area.yMm + TITLE_BASELINE_MM
  );
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, color: PDF_INK_MUTED });
  doc.text(
    truncateText(doc, subtitle, maxWidthMm),
    area.xMm,
    area.yMm + SUBTITLE_BASELINE_MM
  );
}

export function renderSheetCompass(
  doc: jsPDF,
  area: ContentArea,
  northAngle: number | null,
  azimuth: number | null
): void {
  renderBedCompass(
    doc,
    {
      xMm: area.xMm + area.widthMm - COMPASS_MARGIN_MM,
      yMm: area.yMm + COMPASS_MARGIN_MM
    },
    COMPASS_RADIUS_MM,
    northAngle,
    azimuth
  );
}
