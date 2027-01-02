import type { jsPDF } from 'jspdf';

import { normalizeAngle } from '../../../components/beds/layout/utils/cardinalGeometry';
import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/gardenPdf';
import { bedFootprint } from '../../../shared/utils/bedShape/bedShapeGeometry';
import { formatCalendarDayWithYear } from '../../../shared/utils/calendarDay';
import { formatDecimal } from '../../../shared/utils/formatDecimal';
import {
  formatMeters,
  formatSquareMeters
} from '../../../shared/utils/formatMeasures';
import { todayCalendarDate } from '../../../shared/utils/todayCalendarDate';
import type {
  BedPdfExportOptions,
  LocationOverviewItem,
  LocationOverviewPdfData
} from '../../../types/Export/BedPdfExport';
import {
  createOverviewMapper,
  placeOverviewLabels,
  type LetterLabel,
  type NameLabel,
  type OverviewLabels,
  type OverviewMapper
} from '../utils/overviewLabels';
import {
  LIST_ROW_MM,
  LIST_TITLE_MM,
  overviewLayout,
  panelBelowPlan,
  type OverviewLayout
} from '../utils/overviewLayout';
import { getContentArea, type ContentArea } from '../utils/pdfGeometry';
import { fitRoundScale, type RoundScaledBox } from '../utils/pdfScale';
import {
  applyTextStyle,
  drawCenteredText,
  truncateText
} from '../utils/pdfText';
import {
  FONT_SIZE_HEADING_PT,
  FONT_SIZE_LABEL_PT,
  FONT_SIZE_TABLE_BODY_PT,
  LINE_WEIGHT_CONTOUR_MM,
  LINE_WEIGHT_DIMENSION_MM,
  PDF_INK,
  PDF_INK_MUTED,
  PDF_PAPER
} from '../utils/pdfTheme';
import { sizeText } from '../utils/sizeText';
import {
  DIMENSION_GUTTER_BOTTOM_MM,
  renderBedDimensions
} from './renderBedDimensions';
import {
  renderSheetCompass,
  renderSheetTitle,
  SHEET_TITLE_MM
} from './renderSheetTitle';

const GREENHOUSE_DASH_MM = [2, 1.2];
const LABEL_LINE_OFFSET_MM = 1.8;
const LETTER_COLUMN_MM = 7;
const AREA_ROW_MM = 5;
const COLUMN_GAP_MM = 12;
const BAR_HEIGHT_MM = 1.4;
const BAR_GAP_MM = 4;
const BAR_LABEL_GAP_MM = 3.4;
const SCALE_TEXT_GAP_MM = 8;
const MAX_BAR_MM = 45;
const PANEL_OFFSET_MM = 15;
const CM_PER_METER = 100;
const BAR_STEPS_CM = [
  1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10_000, 20_000, 50_000
] as const;

interface PlacedPlan {
  readonly layout: OverviewLayout;
  readonly mapper: OverviewMapper;
  readonly labels: OverviewLabels;
}

function placePlan(
  doc: jsPDF,
  data: LocationOverviewPdfData,
  options: BedPdfExportOptions,
  listedCount = 0
): PlacedPlan {
  const { measures, orientation } = data;
  const layout = overviewLayout(orientation, options, listedCount);
  const box = fitRoundScale(measures.widthCm, measures.heightCm, layout.plan);
  const mapper = createOverviewMapper(measures, box);
  return {
    layout,
    mapper,
    labels: placeOverviewLabels(doc, data, mapper, layout.plan)
  };
}

function drawOutline(
  doc: jsPDF,
  item: LocationOverviewItem,
  mapper: OverviewMapper
): void {
  const footprint = bedFootprint(item);
  if (footprint.type === 'circle') {
    const center = mapper.toPage(footprint.center);
    doc.circle(center.x, center.y, footprint.radius * mapper.box.scale, 'S');
    return;
  }
  const corners = footprint.vertices.map(mapper.toPage);
  for (const [index, from] of corners.entries()) {
    const to = corners[(index + 1) % corners.length] ?? from;
    doc.line(from.x, from.y, to.x, to.y);
  }
}

function drawOutlines(
  doc: jsPDF,
  { beds, greenhouses }: LocationOverviewPdfData,
  mapper: OverviewMapper
): void {
  doc.setDrawColor(...PDF_INK);
  doc.setLineWidth(LINE_WEIGHT_CONTOUR_MM);
  doc.setLineDashPattern(GREENHOUSE_DASH_MM, 0);
  for (const greenhouse of greenhouses) drawOutline(doc, greenhouse, mapper);
  doc.setLineDashPattern([], 0);
  for (const bed of beds) drawOutline(doc, bed, mapper);
}

function drawName(doc: jsPDF, { item, center, isVertical }: NameLabel): void {
  const sizePt = FONT_SIZE_LABEL_PT;
  const shift = (offset: number) =>
    isVertical
      ? { x: center.x + offset, y: center.y }
      : { x: center.x, y: center.y + offset };
  applyTextStyle(doc, { sizePt, weight: 'bold' });
  drawCenteredText(doc, item.name, {
    ...shift(-LABEL_LINE_OFFSET_MM),
    sizePt,
    isVertical
  });
  applyTextStyle(doc, { sizePt });
  drawCenteredText(doc, sizeText(item), {
    ...shift(LABEL_LINE_OFFSET_MM),
    sizePt,
    isVertical
  });
}

function drawLabels(doc: jsPDF, { names, letters }: OverviewLabels): void {
  doc.setDrawColor(...PDF_INK_MUTED);
  doc.setLineWidth(LINE_WEIGHT_DIMENSION_MM / 2);
  for (const { center, leaderTo } of letters) {
    if (leaderTo) doc.line(center.x, center.y, leaderTo.x, leaderTo.y);
  }
  for (const name of names) drawName(doc, name);
  for (const { letter, center, leaderTo } of letters) {
    applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, weight: 'bold' });
    if (leaderTo) {
      doc.setFillColor(...PDF_PAPER);
      doc.circle(
        center.x,
        center.y,
        doc.getTextWidth(letter) / 2 + LABEL_LINE_OFFSET_MM / 3,
        'F'
      );
    }
    drawCenteredText(doc, letter, { ...center, sizePt: FONT_SIZE_LABEL_PT });
  }
}

function barText(lengthCm: number): string {
  return lengthCm >= CM_PER_METER
    ? t('gardenPdf.scale_bar_unit', {
        value: formatDecimal(lengthCm / CM_PER_METER)
      })
    : t('gardenPdf.scale_bar_unit_cm', { value: lengthCm });
}

function drawScaleBar(
  doc: jsPDF,
  box: RoundScaledBox,
  xMm: number,
  yMm: number
): void {
  const lengthCm =
    BAR_STEPS_CM.findLast((step) => step * box.scale <= MAX_BAR_MM) ??
    BAR_STEPS_CM[0];
  const lengthMm = lengthCm * box.scale;
  doc.setDrawColor(...PDF_INK);
  doc.setFillColor(...PDF_INK);
  doc.setLineWidth(LINE_WEIGHT_DIMENSION_MM);
  doc.rect(xMm, yMm, lengthMm, BAR_HEIGHT_MM, 'S');
  doc.rect(xMm, yMm, lengthMm / 2, BAR_HEIGHT_MM, 'F');

  const labelY = yMm + BAR_HEIGHT_MM + BAR_LABEL_GAP_MM;
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT });
  doc.text('0', xMm, labelY);
  doc.text(barText(lengthCm), xMm + lengthMm, labelY, { align: 'center' });
  doc.text(
    t('gardenPdf.scale', { denominator: formatDecimal(box.denominator) }),
    xMm + lengthMm + SCALE_TEXT_GAP_MM,
    labelY
  );
}

function drawAreas(
  doc: jsPDF,
  { measures }: LocationOverviewPdfData,
  area: ContentArea
): void {
  applyTextStyle(doc, { sizePt: FONT_SIZE_HEADING_PT, weight: 'bold' });
  doc.text(t('gardenPdf.areas.title'), area.xMm, area.yMm);
  const rows = [
    [t('gardenPdf.areas.cultivated'), measures.cultivatedCm2],
    [t('gardenPdf.areas.occupied'), measures.occupiedCm2]
  ] as const;
  let y = area.yMm;
  for (const [label, valueCm2] of rows) {
    y += AREA_ROW_MM;
    applyTextStyle(doc, { sizePt: FONT_SIZE_TABLE_BODY_PT });
    doc.text(label, area.xMm, y);
    applyTextStyle(doc, { sizePt: FONT_SIZE_TABLE_BODY_PT, weight: 'bold' });
    doc.text(formatSquareMeters(valueCm2), area.xMm + area.widthMm, y, {
      align: 'right'
    });
  }
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, color: PDF_INK_MUTED });
  doc.text(t('gardenPdf.areas.occupied_hint'), area.xMm, y + AREA_ROW_MM - 1);
}

function drawList(
  doc: jsPDF,
  letters: readonly LetterLabel[],
  area: ContentArea
): readonly LetterLabel[] {
  const capacity = Math.max(
    1,
    Math.floor((area.heightMm - LIST_TITLE_MM) / LIST_ROW_MM + 1e-6)
  );
  applyTextStyle(doc, { sizePt: FONT_SIZE_HEADING_PT, weight: 'bold' });
  doc.text(t('gardenPdf.unfit'), area.xMm, area.yMm);
  let y = area.yMm + LIST_TITLE_MM;
  for (const { letter, item } of letters.slice(0, capacity)) {
    applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT });
    const size = sizeText(item);
    const sizeWidth = doc.getTextWidth(size);
    doc.text(size, area.xMm + area.widthMm, y, { align: 'right' });
    doc.text(
      truncateText(
        doc,
        item.name,
        area.widthMm - LETTER_COLUMN_MM - sizeWidth - 2
      ),
      area.xMm + LETTER_COLUMN_MM,
      y
    );
    applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, weight: 'bold' });
    doc.text(letter, area.xMm, y);
    y += LIST_ROW_MM;
  }
  return letters.slice(capacity);
}

function continuationColumns(content: ContentArea): readonly ContentArea[] {
  const widthMm = (content.widthMm - COLUMN_GAP_MM) / 2;
  const column = {
    xMm: content.xMm,
    yMm: content.yMm + SHEET_TITLE_MM + AREA_ROW_MM,
    widthMm,
    heightMm: content.heightMm - SHEET_TITLE_MM - AREA_ROW_MM
  };
  return [column, { ...column, xMm: column.xMm + widthMm + COLUMN_GAP_MM }];
}

export function renderLocationOverviewSheet(
  doc: jsPDF,
  data: LocationOverviewPdfData,
  options: BedPdfExportOptions,
  generationDate: Date = new Date()
): void {
  const content = getContentArea(data.orientation);
  const title = {
    title: data.locationName,
    subtitle: t('gardenPdf.subtitle', {
      name: t('gardenPdf.overview'),
      date: formatCalendarDayWithYear(todayCalendarDate(generationDate))
    })
  };
  renderSheetTitle(doc, title, content);
  if (options.showCompass) {
    renderSheetCompass(
      doc,
      content,
      data.northAngle,
      data.northAngle === null ? null : normalizeAngle(data.northAngle)
    );
  }

  const first = placePlan(doc, data, options);
  const { layout, mapper, labels } = placePlan(
    doc,
    data,
    options,
    first.labels.letters.length
  );
  const { box } = mapper;
  drawOutlines(doc, data, mapper);
  if (options.showDimensions) {
    renderBedDimensions(
      doc,
      box,
      data.measures.widthCm,
      data.measures.heightCm,
      formatMeters
    );
  }
  drawLabels(doc, labels);

  const planBottom =
    box.offsetYMm +
    box.heightMm +
    (options.showDimensions ? DIMENSION_GUTTER_BOTTOM_MM : 0);
  drawScaleBar(doc, box, content.xMm, planBottom + BAR_GAP_MM);
  const { areas, list } = panelBelowPlan(
    layout,
    data.orientation,
    planBottom + BAR_GAP_MM + PANEL_OFFSET_MM
  );
  drawAreas(doc, data, areas);

  if (labels.letters.length === 0) return;
  let pending = drawList(doc, labels.letters, list);
  while (pending.length > 0) {
    doc.addPage('a4', data.orientation);
    renderSheetTitle(doc, title, content);
    for (const column of continuationColumns(content)) {
      if (pending.length > 0) pending = drawList(doc, pending, column);
    }
  }
}
