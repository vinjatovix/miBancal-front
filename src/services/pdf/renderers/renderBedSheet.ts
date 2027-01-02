import type { jsPDF } from 'jspdf';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/gardenPdf';
import { geometryForShape } from '../../../shared/utils/bedShape/bedShapeGeometry';
import { formatCalendarDayWithYear } from '../../../shared/utils/calendarDay';
import { formatDecimal } from '../../../shared/utils/formatDecimal';
import { todayCalendarDate } from '../../../shared/utils/todayCalendarDate';
import type {
  BedPdfExportOptions,
  BedPdfSheetData
} from '../../../types/Export/BedPdfExport';
import { bedPlanArea } from '../utils/bedSheetLayout';
import { getContentArea, type ContentArea } from '../utils/pdfGeometry';
import { fitRoundScale, type RoundScaledBox } from '../utils/pdfScale';
import { applyTextStyle } from '../utils/pdfText';
import {
  FONT_SIZE_LABEL_PT,
  LINE_WEIGHT_CONTOUR_MM,
  PDF_BED_FILL,
  PDF_INK
} from '../utils/pdfTheme';
import { renderBedDimensions } from './renderBedDimensions';
import { renderBedFacts } from './renderBedFacts';
import { gridLegendText, renderBedGrid } from './renderBedGrid';
import {
  hidesSeedCounts,
  renderCropMarkers,
  renderPresenceLegend
} from './renderCropMarkers';
import {
  COMPASS_WIDTH_MM,
  renderSheetCompass,
  renderSheetTitle,
  SHEET_TITLE_MM
} from './renderSheetTitle';
import { renderSpeciesTable } from './renderSpeciesTable';

const FACTS_BASELINE_MM = 19;
const HEADER_GAP_MM = 5;
const LEGEND_ROW_MM = 5.5;
const DIMENSIONS_MM = 10;
const TABLE_GAP_MM = 4;

function drawTitle(
  doc: jsPDF,
  sheet: BedPdfSheetData,
  content: ContentArea,
  generationDate: Date
): void {
  renderSheetTitle(
    doc,
    {
      title: sheet.bedName,
      subtitle: t('gardenPdf.subtitle', {
        name: sheet.locationName,
        date: formatCalendarDayWithYear(todayCalendarDate(generationDate))
      })
    },
    content
  );
}

function drawHeader(
  doc: jsPDF,
  sheet: BedPdfSheetData,
  options: BedPdfExportOptions,
  content: ContentArea,
  generationDate: Date
): number {
  drawTitle(doc, sheet, content, generationDate);
  if (options.showCompass) {
    renderSheetCompass(doc, content, sheet.northAngle, sheet.bedAzimuth);
  }
  const factsBottom = renderBedFacts(
    doc,
    sheet,
    { ...content, yMm: content.yMm + FACTS_BASELINE_MM },
    content.widthMm - COMPASS_WIDTH_MM
  );
  return factsBottom + HEADER_GAP_MM - content.yMm;
}

function drawContour(
  doc: jsPDF,
  sheet: BedPdfSheetData,
  box: RoundScaledBox,
  style: 'F' | 'S'
): void {
  const outline = geometryForShape(sheet.shape).outline({
    width: sheet.widthCm,
    height: sheet.heightCm
  });
  doc.setFillColor(...PDF_BED_FILL);
  doc.setDrawColor(...PDF_INK);
  doc.setLineWidth(LINE_WEIGHT_CONTOUR_MM);
  doc.setLineDashPattern([], 0);
  if (outline.type === 'circle') {
    doc.circle(
      box.offsetXMm + outline.cx * box.scale,
      box.offsetYMm + outline.cy * box.scale,
      outline.r * box.scale,
      style
    );
    return;
  }
  doc.rect(box.offsetXMm, box.offsetYMm, box.widthMm, box.heightMm, style);
}

function drawLegend(
  doc: jsPDF,
  sheet: BedPdfSheetData,
  options: BedPdfExportOptions,
  box: RoundScaledBox,
  origin: { readonly x: number; readonly y: number }
): number {
  let { y } = origin;
  if (sheet.markers.length > 0) {
    renderPresenceLegend(doc, sheet.markers, { x: origin.x, y });
    y += LEGEND_ROW_MM + 1.5;
  }
  const scale = t('gardenPdf.scale', {
    denominator: formatDecimal(box.denominator)
  });
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT });
  const seeds = hidesSeedCounts(sheet.markers, box.scale)
    ? t('gardenPdf.seeds_hint')
    : '';
  const grids = gridLegendText(options.gridLayers, box.scale);
  for (const line of [seeds, grids, scale]) {
    if (!line) continue;
    doc.text(line, origin.x, y);
    y += LEGEND_ROW_MM - 1;
  }
  return y;
}

function drawPlan(
  doc: jsPDF,
  sheet: BedPdfSheetData,
  options: BedPdfExportOptions,
  content: ContentArea,
  headerMm: number
): number {
  const bed = {
    shape: sheet.shape,
    width: sheet.widthCm,
    height: sheet.heightCm
  };
  const box = fitRoundScale(
    bed.width,
    bed.height,
    bedPlanArea(
      content,
      { options, speciesCount: sheet.speciesSummary.length },
      headerMm
    )
  );

  drawContour(doc, sheet, box, 'F');
  renderBedGrid(doc, box, bed, options.gridLayers);
  drawContour(doc, sheet, box, 'S');
  if (options.showDimensions) {
    renderBedDimensions(doc, box, bed.width, bed.height);
  }
  renderCropMarkers(doc, sheet.markers, box, bed);

  const planBottom =
    box.offsetYMm + box.heightMm + (options.showDimensions ? DIMENSIONS_MM : 0);
  const legendBottom = drawLegend(doc, sheet, options, box, {
    x: content.xMm,
    y: planBottom + LEGEND_ROW_MM
  });
  return legendBottom + TABLE_GAP_MM;
}

function below(content: ContentArea, topMm: number): ContentArea {
  return {
    ...content,
    yMm: topMm,
    heightMm: content.yMm + content.heightMm - topMm
  };
}

function drawTable(
  doc: jsPDF,
  sheet: BedPdfSheetData,
  content: ContentArea,
  topMm: number,
  generationDate: Date
): void {
  let rest = renderSpeciesTable(
    doc,
    below(content, topMm),
    sheet.speciesSummary
  );
  while (rest !== null) {
    doc.addPage('a4', sheet.orientation);
    drawTitle(doc, sheet, content, generationDate);
    rest = renderSpeciesTable(
      doc,
      below(content, content.yMm + SHEET_TITLE_MM),
      sheet.speciesSummary,
      rest
    );
  }
}

export function renderBedSheet(
  doc: jsPDF,
  sheet: BedPdfSheetData,
  options: BedPdfExportOptions,
  generationDate: Date = new Date()
): void {
  const content = getContentArea(sheet.orientation);
  const headerMm = drawHeader(doc, sheet, options, content, generationDate);
  const planBottom = options.includeBedSheets
    ? drawPlan(doc, sheet, options, content, headerMm)
    : content.yMm + headerMm + TABLE_GAP_MM;
  if (options.includePlantList || sheet.isEmpty) {
    drawTable(doc, sheet, content, planBottom, generationDate);
  }
}
