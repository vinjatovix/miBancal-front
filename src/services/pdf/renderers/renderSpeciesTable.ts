import type { jsPDF } from 'jspdf';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import '../../../i18n/messages/beds';
import '../../../i18n/messages/gardenPdf';
import {
  CROP_PRESENCES,
  type CropPresence
} from '../../../shared/utils/cropPresence';
import { formatDecimal } from '../../../shared/utils/formatDecimal';
import type { SpeciesSummaryItem } from '../../../types/Export/BedPdfExport';
import { TABLE_ROW_MM } from '../utils/bedSheetLayout';
import type { ContentArea } from '../utils/pdfGeometry';
import { applyTextStyle, truncateText } from '../utils/pdfText';
import {
  FONT_SIZE_HEADING_PT,
  FONT_SIZE_LABEL_PT,
  FONT_SIZE_TABLE_BODY_PT,
  LINE_WEIGHT_DIMENSION_MM,
  PDF_GRID,
  PDF_INK_MUTED
} from '../utils/pdfTheme';

const DASH = '–';
const SEPARATOR = ' · ';
const TITLE_MM = 6;
const HEADER_MM = 6;
const TOTAL_MM = 6;
const NUMBER_COLUMN_MM = 11;
const FIGURE_COLUMN_MM = 26;
const NAME_BASELINE_MM = 3.6;
const TAXONOMY_BASELINE_MM = 7.3;

interface FigureColumn {
  readonly label: I18nKey;
  readonly total: string;
  value(item: SpeciesSummaryItem): string;
}

function countOf(
  summary: readonly SpeciesSummaryItem[],
  presence: CropPresence
): number {
  return summary.reduce((sum, { counts }) => sum + counts[presence], 0);
}

function figureColumns(
  summary: readonly SpeciesSummaryItem[]
): readonly FigureColumn[] {
  const presences = Object.values(CROP_PRESENCES).filter(
    (presence) => countOf(summary, presence) > 0
  );
  return [
    {
      label: 'gardenPdf.table.spacing',
      total: '',
      value: ({ spacingCm }) =>
        t('bed.export.pdf_dimension_cm', { value: formatDecimal(spacingCm) })
    },
    ...presences.map((presence) => ({
      label: `gardenPdf.table.${presence}` as const,
      total: String(countOf(summary, presence)),
      value: ({ counts }: SpeciesSummaryItem) =>
        counts[presence] === 0 ? DASH : String(counts[presence])
    }))
  ];
}

function drawFigures(
  doc: jsPDF,
  columns: readonly FigureColumn[],
  area: ContentArea,
  baselineMm: number,
  textOf: (column: FigureColumn) => string
): void {
  const right = area.xMm + area.widthMm;
  for (const [index, column] of columns.entries()) {
    const x = right - (columns.length - 1 - index) * FIGURE_COLUMN_MM;
    doc.text(textOf(column), x, baselineMm, { align: 'right' });
  }
}

function drawHeader(
  doc: jsPDF,
  columns: readonly FigureColumn[],
  area: ContentArea
): number {
  applyTextStyle(doc, { sizePt: FONT_SIZE_HEADING_PT, weight: 'bold' });
  doc.text(t('gardenPdf.table.title'), area.xMm, area.yMm);
  const baseline = area.yMm + TITLE_MM;
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, color: PDF_INK_MUTED });
  doc.text(t('gardenPdf.table.number'), area.xMm, baseline);
  doc.text(t('gardenPdf.table.plant'), area.xMm + NUMBER_COLUMN_MM, baseline);
  drawFigures(doc, columns, area, baseline, ({ label }) => t(label));
  return area.yMm + TITLE_MM + HEADER_MM - NAME_BASELINE_MM;
}

function drawRow(
  doc: jsPDF,
  item: SpeciesSummaryItem,
  columns: readonly FigureColumn[],
  area: ContentArea,
  topMm: number
): void {
  const baseline = topMm + NAME_BASELINE_MM;
  const nameX = area.xMm + NUMBER_COLUMN_MM;
  const nameWidth =
    area.widthMm - NUMBER_COLUMN_MM - columns.length * FIGURE_COLUMN_MM;
  applyTextStyle(doc, { sizePt: FONT_SIZE_TABLE_BODY_PT, weight: 'bold' });
  doc.text(item.key, area.xMm, baseline);
  drawFigures(doc, columns, area, baseline, (column) => column.value(item));
  applyTextStyle(doc, { sizePt: FONT_SIZE_TABLE_BODY_PT });
  doc.text(truncateText(doc, item.commonName, nameWidth), nameX, baseline);

  const taxonomyBaseline = topMm + TAXONOMY_BASELINE_MM;
  applyTextStyle(doc, {
    sizePt: FONT_SIZE_LABEL_PT,
    weight: 'italic',
    color: PDF_INK_MUTED
  });
  const scientific = truncateText(doc, item.scientificName ?? '', nameWidth);
  if (scientific) doc.text(scientific, nameX, taxonomyBaseline);
  const scientificWidth = scientific ? doc.getTextWidth(scientific) : 0;
  if (item.familyName) {
    applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, color: PDF_INK_MUTED });
    const family = `${scientific ? SEPARATOR : ''}${item.familyName}`;
    doc.text(
      truncateText(doc, family, nameWidth - scientificWidth),
      nameX + scientificWidth,
      taxonomyBaseline
    );
  }

  const ruleY = topMm + TABLE_ROW_MM - 0.9;
  doc.setDrawColor(...PDF_GRID);
  doc.setLineWidth(LINE_WEIGHT_DIMENSION_MM / 2);
  doc.line(area.xMm, ruleY, area.xMm + area.widthMm, ruleY);
}

function drawTotal(
  doc: jsPDF,
  columns: readonly FigureColumn[],
  area: ContentArea,
  topMm: number
): void {
  const baseline = topMm + NAME_BASELINE_MM;
  applyTextStyle(doc, { sizePt: FONT_SIZE_TABLE_BODY_PT, weight: 'bold' });
  doc.text(t('gardenPdf.table.total'), area.xMm + NUMBER_COLUMN_MM, baseline);
  drawFigures(doc, columns, area, baseline, ({ total }) => total);
}

function rowsThatFit(heightMm: number, pendingRows: number): number {
  const room = heightMm - TITLE_MM - HEADER_MM;
  if (pendingRows * TABLE_ROW_MM + TOTAL_MM <= room) return pendingRows;
  return Math.max(
    0,
    Math.min(pendingRows - 1, Math.floor(room / TABLE_ROW_MM))
  );
}

export function renderSpeciesTable(
  doc: jsPDF,
  area: ContentArea,
  summary: readonly SpeciesSummaryItem[],
  fromRow = 0
): number | null {
  if (summary.length === 0) {
    applyTextStyle(doc, {
      sizePt: FONT_SIZE_TABLE_BODY_PT,
      weight: 'italic',
      color: PDF_INK_MUTED
    });
    doc.text(t('bed.export.pdf_empty_bed'), area.xMm, area.yMm);
    return null;
  }

  const pending = summary.slice(fromRow);
  const shownCount = rowsThatFit(area.heightMm, pending.length);
  if (shownCount === 0 && pending.length > 0 && fromRow === 0) return 0;

  const columns = figureColumns(summary);
  let y = drawHeader(doc, columns, area);
  for (const item of pending.slice(0, shownCount)) {
    drawRow(doc, item, columns, area, y);
    y += TABLE_ROW_MM;
  }
  if (shownCount < pending.length) return fromRow + shownCount;
  drawTotal(doc, columns, area, y);
  return null;
}
