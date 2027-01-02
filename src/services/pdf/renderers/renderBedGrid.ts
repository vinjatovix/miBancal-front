import type { jsPDF } from 'jspdf';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import '../../../i18n/messages/gardenPdf';
import { geometryForShape } from '../../../shared/utils/bedShape/bedShapeGeometry';
import type { ShapedBedSize } from '../../../shared/utils/bedShape/bedShapeTypes';
import type { PdfGridLayer } from '../../../types/Export/BedPdfExport';
import type { ScaledBox } from '../utils/pdfGeometry';
import { applyTextStyle } from '../utils/pdfText';
import { FONT_SIZE_LABEL_PT, PDF_GRID, PDF_INK_MUTED } from '../utils/pdfTheme';

interface GridLineStyle {
  readonly lineWidthMm: number;
  readonly dashMm: readonly number[];
  readonly legendKey: I18nKey;
}

const LINE_STYLES: readonly GridLineStyle[] = [
  { lineWidthMm: 0.2, dashMm: [], legendKey: 'gardenPdf.grid.first' },
  { lineWidthMm: 0.15, dashMm: [2, 1], legendKey: 'gardenPdf.grid.second' },
  { lineWidthMm: 0.13, dashMm: [0.8, 0.8], legendKey: 'gardenPdf.grid.third' },
  { lineWidthMm: 0.13, dashMm: [0.2, 0.8], legendKey: 'gardenPdf.grid.fourth' }
];

const MIN_LINE_GAP_MM = 1;
const MIN_LABEL_GAP_MM = 8;
const LABEL_OFFSET_MM = 1.2;
const ROUNDING_CM = 1e-6;

export interface DrawableGrids {
  readonly drawn: readonly PdfGridLayer[];
  readonly tooFine: readonly PdfGridLayer[];
}

export function drawableGrids(
  layers: readonly PdfGridLayer[],
  scale: number
): DrawableGrids {
  const sorted = layers
    .filter((layer) => layer.stepCm > 0)
    .sort((a, b) => b.stepCm - a.stepCm);
  const isVisible = (layer: PdfGridLayer) =>
    layer.stepCm * scale >= MIN_LINE_GAP_MM;
  return {
    drawn: sorted.filter(isVisible),
    tooFine: sorted.filter((layer) => !isVisible(layer))
  };
}

function styleAt(rank: number): GridLineStyle {
  return LINE_STYLES[Math.min(rank, LINE_STYLES.length - 1)];
}

function marksAlong(lengthCm: number, stepCm: number): readonly number[] {
  const count = Math.ceil((lengthCm - ROUNDING_CM) / stepCm) - 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) => (i + 1) * stepCm);
}

function crossingAt(
  bed: ShapedBedSize,
  atCm: number,
  lengthCm: number
): readonly [number, number] {
  const outline = geometryForShape(bed.shape).outline(bed);
  if (outline.type === 'polygon') return [0, lengthCm];
  const half = Math.sqrt(Math.max(0, outline.r ** 2 - (atCm - outline.r) ** 2));
  return [outline.r - half, outline.r + half];
}

function drawLayer(
  doc: jsPDF,
  box: ScaledBox,
  bed: ShapedBedSize,
  stepCm: number
): void {
  const toX = (cm: number) => box.offsetXMm + cm * box.scale;
  const toY = (cm: number) => box.offsetYMm + cm * box.scale;
  for (const x of marksAlong(bed.width, stepCm)) {
    const [from, to] = crossingAt(bed, x, bed.height);
    doc.line(toX(x), toY(from), toX(x), toY(to));
  }
  for (const y of marksAlong(bed.height, stepCm)) {
    const [from, to] = crossingAt(bed, y, bed.width);
    doc.line(toX(from), toY(y), toX(to), toY(y));
  }
}

function drawDistances(
  doc: jsPDF,
  box: ScaledBox,
  bed: ShapedBedSize,
  stepCm: number
): void {
  const every = Math.ceil(MIN_LABEL_GAP_MM / (stepCm * box.scale)) * stepCm;
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, color: PDF_INK_MUTED });
  for (const x of [0, ...marksAlong(bed.width, every)]) {
    doc.text(
      String(x),
      box.offsetXMm + x * box.scale,
      box.offsetYMm - LABEL_OFFSET_MM,
      { align: 'center' }
    );
  }
  for (const y of marksAlong(bed.height, every)) {
    doc.text(
      String(y),
      box.offsetXMm + box.widthMm + LABEL_OFFSET_MM,
      box.offsetYMm + y * box.scale + 1
    );
  }
}

export function renderBedGrid(
  doc: jsPDF,
  box: ScaledBox,
  bed: ShapedBedSize,
  layers: readonly PdfGridLayer[]
): void {
  const { drawn } = drawableGrids(layers, box.scale);
  if (drawn.length === 0) return;

  doc.setDrawColor(...PDF_GRID);
  for (const [rank, layer] of drawn.entries()) {
    const style = styleAt(rank);
    doc.setLineWidth(style.lineWidthMm);
    doc.setLineDashPattern([...style.dashMm], 0);
    drawLayer(doc, box, bed, layer.stepCm);
  }
  doc.setLineDashPattern([], 0);
  drawDistances(doc, box, bed, drawn[0].stepCm);
}

export function gridLegendText(
  layers: readonly PdfGridLayer[],
  scale: number
): string {
  const { drawn, tooFine } = drawableGrids(layers, scale);
  const sentences: string[] = [];
  if (drawn.length > 0) {
    const lines = drawn
      .map((layer, rank) => t(styleAt(rank).legendKey, { step: layer.stepCm }))
      .join('; ');
    sentences.push(t('gardenPdf.grid.legend', { lines }));
  }
  if (tooFine.length > 0) {
    const steps = tooFine.map((layer) => layer.stepCm).join(', ');
    sentences.push(t('gardenPdf.grid.too_fine', { steps }));
  }
  return sentences.join(' ');
}
