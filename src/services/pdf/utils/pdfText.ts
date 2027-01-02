import type { jsPDF } from 'jspdf';

import { FONT_FAMILY, PDF_INK, type RgbColor } from './pdfTheme';

const MM_PER_PT = 25.4 / 72;
const CAP_HEIGHT_RATIO = 0.72;
const ELLIPSIS = '…';

export interface TextStyle {
  readonly sizePt: number;
  readonly weight?: 'normal' | 'bold' | 'italic';
  readonly color?: RgbColor;
}

export function applyTextStyle(
  doc: jsPDF,
  { sizePt, weight = 'normal', color = PDF_INK }: TextStyle
): void {
  doc.setFont(FONT_FAMILY, weight);
  doc.setFontSize(sizePt);
  doc.setTextColor(...color);
}

export function capHeightMm(sizePt: number): number {
  return sizePt * MM_PER_PT * CAP_HEIGHT_RATIO;
}

export function truncateText(
  doc: jsPDF,
  text: string,
  maxWidthMm: number
): string {
  if (doc.getTextWidth(text) <= maxWidthMm) return text;
  let value = text;
  while (
    value.length > 1 &&
    doc.getTextWidth(`${value}${ELLIPSIS}`) > maxWidthMm
  ) {
    value = value.slice(0, -1);
  }
  return `${value}${ELLIPSIS}`;
}

export interface CenteredText {
  readonly x: number;
  readonly y: number;
  readonly sizePt: number;
  readonly isVertical?: boolean;
}

export function drawCenteredText(
  doc: jsPDF,
  text: string,
  { x, y, sizePt, isVertical = false }: CenteredText
): void {
  const halfWidth = doc.getTextWidth(text) / 2;
  const halfHeight = capHeightMm(sizePt) / 2;
  if (isVertical) {
    doc.text(text, x + halfHeight, y + halfWidth, { angle: 90 });
    return;
  }
  doc.text(text, x - halfWidth, y + halfHeight);
}
